// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "@openzeppelin/contracts-upgradeable/token/ERC20/ERC20Upgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/metatx/ERC2771ContextUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/utils/MulticallUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import "@openzeppelin/contracts/interfaces/IERC20.sol";

/**
 * @title CreatorCoin
 * @dev Upgradeable ERC20 token with fee-on-transfer, gasless transactions, and media URI support
 * Inspired by Zora's creator economy model with built-in reward distribution
 */
contract CreatorCoin is ERC20Upgradeable, UUPSUpgradeable, ERC2771ContextUpgradeable, MulticallUpgradeable, OwnableUpgradeable {
    
    // Fee configuration
    uint16 public creatorFeeBps;        // Creator fee in basis points (1 bp = 0.01%)
    uint16 public protocolFeeBps;       // Protocol fee in basis points
    address public creator;             // Original creator of the token
    address public protocolTreasury;    // Protocol treasury address
    string public mediaURI;             // IPFS URI for associated media content

    // Reward tracking
    mapping(address => uint256) public unclaimedRewards;    // Unclaimed rewards per address
    uint256 public protocolUnclaimed;                       // Unclaimed protocol fees

    // Events
    event MediaURIUpdated(string newURI);
    event RewardsClaimed(address indexed by, uint256 amount);
    event ProtocolFeeClaimed(address indexed treasury, uint256 amount);
    event FeePaid(address indexed from, uint256 creatorAmount, uint256 protocolAmount);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor(address trustedForwarder) ERC2771ContextUpgradeable(trustedForwarder) {
        _disableInitializers();
    }

    /**
     * @dev Initialize the creator coin with all necessary parameters
     * @param name Token name
     * @param symbol Token symbol  
     * @param _mediaURI IPFS URI for media content
     * @param _creator Creator address who will own the token
     * @param _creatorFeeBps Creator fee in basis points (max 1000 = 10%)
     * @param _protocolFeeBps Protocol fee in basis points (max 1000 = 10%)
     * @param _protocolTreasury Protocol treasury address
     * @param initialSupply Initial token supply to mint to creator
     */
    function initialize(
        string memory name,
        string memory symbol,
        string memory _mediaURI,
        address _creator,
        uint16 _creatorFeeBps,
        uint16 _protocolFeeBps,
        address _protocolTreasury,
        uint256 initialSupply
    ) public initializer {
        require(_creator != address(0), "CreatorCoin: creator cannot be zero address");
        require(_protocolTreasury != address(0), "CreatorCoin: protocol treasury cannot be zero address");
        require(_creatorFeeBps <= 1000, "CreatorCoin: creator fee too high");
        require(_protocolFeeBps <= 1000, "CreatorCoin: protocol fee too high");
        require(_creatorFeeBps + _protocolFeeBps <= 2000, "CreatorCoin: total fees too high");

        __ERC20_init(name, symbol);
        __UUPSUpgradeable_init();
        __Ownable_init(_creator);

        creator = _creator;
        creatorFeeBps = _creatorFeeBps;
        protocolFeeBps = _protocolFeeBps;
        protocolTreasury = _protocolTreasury;
        mediaURI = _mediaURI;

        // Mint initial supply to creator
        if (initialSupply > 0) {
            _mint(_creator, initialSupply);
        }
    }

    /**
     * @dev Override update to implement fee-on-transfer mechanism
     * Fees are deducted from the transfer amount and accumulated as rewards
     */
    function _update(address from, address to, uint256 amount) internal override {
        // Exempt transfers involving contract address from fees (for claims and internal operations)
        if (from == address(this) || to == address(this) || from == address(0) || to == address(0)) {
            // This is a mint, burn, or claim - no fees
            super._update(from, to, amount);
            return;
        }

        // This is a regular transfer between users - apply fees
        uint256 creatorFee = (amount * creatorFeeBps) / 10000;
        uint256 protocolFee = (amount * protocolFeeBps) / 10000;
        uint256 finalAmount = amount - creatorFee - protocolFee;

        // Update balances for fees
        if (creatorFee > 0) {
            super._update(from, address(this), creatorFee);
            unclaimedRewards[creator] += creatorFee;
        }
        if (protocolFee > 0) {
            super._update(from, address(this), protocolFee);
            protocolUnclaimed += protocolFee;
        }

        // Transfer remaining amount to recipient
        super._update(from, to, finalAmount);
        
        emit FeePaid(from, creatorFee, protocolFee);
    }

    /**
     * @dev Allow any address to claim their accumulated rewards
     */
    function claimRewards() external {
        uint256 amount = unclaimedRewards[_msgSender()];
        require(amount > 0, "CreatorCoin: no rewards to claim");
        
        unclaimedRewards[_msgSender()] = 0;
        _transfer(address(this), _msgSender(), amount);
        
        emit RewardsClaimed(_msgSender(), amount);
    }

    /**
     * @dev Allow protocol treasury to claim accumulated protocol fees
     */
    function claimProtocolFee() external {
        require(_msgSender() == protocolTreasury, "CreatorCoin: not protocol treasury");
        uint256 amount = protocolUnclaimed;
        require(amount > 0, "CreatorCoin: no protocol fees to claim");
        
        protocolUnclaimed = 0;
        _transfer(address(this), _msgSender(), amount);
        
        emit ProtocolFeeClaimed(_msgSender(), amount);
    }

    /**
     * @dev Update the media URI - only owner (creator) can call this
     * @param newURI New IPFS URI for media content
     */
    function updateMediaURI(string memory newURI) external onlyOwner {
        mediaURI = newURI;
        emit MediaURIUpdated(newURI);
    }

    /**
     * @dev Get unclaimed rewards for a specific address
     * @param account Address to check rewards for
     * @return Amount of unclaimed rewards
     */
    function getUnclaimedRewards(address account) external view returns (uint256) {
        return unclaimedRewards[account];
    }

    /**
     * @dev Get total unclaimed protocol fees
     * @return Amount of unclaimed protocol fees
     */
    function getProtocolUnclaimed() external view returns (uint256) {
        return protocolUnclaimed;
    }

    /**
     * @dev Calculate fees for a given transfer amount
     * @param amount Transfer amount
     * @return creatorFee Creator fee amount
     * @return protocolFee Protocol fee amount  
     * @return finalAmount Amount after fees
     */
    function calculateFees(uint256 amount) external view returns (uint256 creatorFee, uint256 protocolFee, uint256 finalAmount) {
        creatorFee = (amount * creatorFeeBps) / 10000;
        protocolFee = (amount * protocolFeeBps) / 10000;
        finalAmount = amount - creatorFee - protocolFee;
    }

    /**
     * @dev Authorize upgrade - only owner can upgrade
     */
    function _authorizeUpgrade(address newImplementation) internal override onlyOwner {}

    /**
     * @dev Required override for ERC2771Context to support gasless transactions
     */
    function _msgSender() internal view override(ContextUpgradeable, ERC2771ContextUpgradeable) returns (address) {
        return ERC2771ContextUpgradeable._msgSender();
    }

    /**
     * @dev Required override for ERC2771Context to support gasless transactions
     */
    function _msgData() internal view override(ContextUpgradeable, ERC2771ContextUpgradeable) returns (bytes calldata) {
        return ERC2771ContextUpgradeable._msgData();
    }

    /**
     * @dev Required override for context suffix length  
     */
    function _contextSuffixLength() internal view override(ContextUpgradeable, ERC2771ContextUpgradeable) returns (uint256) {
        return ERC2771ContextUpgradeable._contextSuffixLength();
    }

    /**
     * @dev Get the current version of the contract
     */
    function version() external pure returns (string memory) {
        return "1.0.0";
    }

    /**
     * @dev Emergency function to recover stuck tokens (not this token)
     * Only owner can call this function
     */
    function recoverToken(address tokenAddress, uint256 amount) external onlyOwner {
        require(tokenAddress != address(this), "CreatorCoin: cannot recover own tokens");
        IERC20(tokenAddress).transfer(owner(), amount);
    }
}
