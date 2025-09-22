// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/utils/MulticallUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/metatx/ERC2771ContextUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";
import "./CreatorCoin.sol";

/**
 * @title CreatorCoinFactory
 * @dev Factory contract for deploying upgradeable CreatorCoin tokens
 * Manages protocol fees and provides registry of all deployed coins
 */
contract CreatorCoinFactory is UUPSUpgradeable, OwnableUpgradeable, MulticallUpgradeable, ERC2771ContextUpgradeable {
    
    // Factory configuration
    address public logicImplementation;     // Logic contract address for proxies
    address public trustedForwarder;        // Trusted forwarder for gasless transactions
    address public protocolTreasury;        // Protocol treasury address
    uint16 public protocolFeeBps;           // Protocol fee in basis points
    
    // Registry
    address[] public allCoins;              // Array of all deployed coin addresses
    mapping(address => bool) public isDeployedCoin;  // Track valid deployed coins
    mapping(address => address[]) public creatorCoins;  // Coins by creator address

    // Events
    event CreatorCoinDeployed(
        address indexed creator, 
        address indexed coin, 
        string name, 
        string symbol, 
        string mediaURI,
        uint16 creatorFeeBps,
        uint256 initialSupply
    );
    event ProtocolFeeChanged(uint16 newFeeBps, address newTreasury);
    event LogicImplementationUpdated(address newImplementation);
    event TrustedForwarderUpdated(address newForwarder);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    /**
     * @dev Initialize the factory with logic contract and configuration
     * @param _logic Address of the CreatorCoin logic implementation
     * @param _forwarder Trusted forwarder for gasless transactions
     * @param _protocolTreasury Protocol treasury address
     * @param _feeBps Protocol fee in basis points
     */
    function initialize(
        address _logic, 
        address _forwarder, 
        address _protocolTreasury, 
        uint16 _feeBps
    ) public initializer {
        require(_logic != address(0), "Factory: logic cannot be zero address");
        require(_protocolTreasury != address(0), "Factory: treasury cannot be zero address");
        require(_feeBps <= 1000, "Factory: protocol fee too high");

        __Ownable_init(_msgSender());
        __UUPSUpgradeable_init();
        __ERC2771Context_init(_forwarder);

        logicImplementation = _logic;
        trustedForwarder = _forwarder;
        protocolTreasury = _protocolTreasury;
        protocolFeeBps = _feeBps;
    }

    /**
     * @dev Deploy a new CreatorCoin token
     * @param name Token name
     * @param symbol Token symbol
     * @param mediaURI IPFS URI for media content
     * @param creatorFeeBps Creator fee in basis points (max 1000 = 10%)
     * @param initialSupply Initial token supply
     * @return coin Address of the deployed coin
     */
    function createCreatorCoin(
        string memory name,
        string memory symbol,
        string memory mediaURI,
        uint16 creatorFeeBps,
        uint256 initialSupply
    ) external returns (address coin) {
        require(bytes(name).length > 0, "Factory: name cannot be empty");
        require(bytes(symbol).length > 0, "Factory: symbol cannot be empty");
        require(creatorFeeBps <= 1000, "Factory: creator fee too high");
        require(creatorFeeBps + protocolFeeBps <= 2000, "Factory: total fees too high");

        address creator = _msgSender();

        // Prepare initialization data
        bytes memory initData = abi.encodeWithSelector(
            CreatorCoin.initialize.selector,
            name,
            symbol,
            mediaURI,
            creator,
            creatorFeeBps,
            protocolFeeBps,
            protocolTreasury,
            trustedForwarder,
            initialSupply
        );

        // Deploy proxy with initialization
        coin = address(new ERC1967Proxy(logicImplementation, initData));

        // Register the coin
        allCoins.push(coin);
        isDeployedCoin[coin] = true;
        creatorCoins[creator].push(coin);

        emit CreatorCoinDeployed(
            creator,
            coin,
            name,
            symbol,
            mediaURI,
            creatorFeeBps,
            initialSupply
        );
    }

    /**
     * @dev Set protocol fee and treasury - only owner
     * @param newFeeBps New protocol fee in basis points
     * @param newTreasury New protocol treasury address
     */
    function setProtocolFee(uint16 newFeeBps, address newTreasury) external onlyOwner {
        require(newFeeBps <= 1000, "Factory: fee too high");
        require(newTreasury != address(0), "Factory: treasury cannot be zero address");
        
        protocolFeeBps = newFeeBps;
        protocolTreasury = newTreasury;
        
        emit ProtocolFeeChanged(newFeeBps, newTreasury);
    }

    /**
     * @dev Update the logic implementation - only owner
     * @param newImplementation New logic contract address
     */
    function updateLogicImplementation(address newImplementation) external onlyOwner {
        require(newImplementation != address(0), "Factory: implementation cannot be zero address");
        logicImplementation = newImplementation;
        emit LogicImplementationUpdated(newImplementation);
    }

    /**
     * @dev Update the trusted forwarder - only owner
     * @param newForwarder New trusted forwarder address
     */
    function updateTrustedForwarder(address newForwarder) external onlyOwner {
        trustedForwarder = newForwarder;
        emit TrustedForwarderUpdated(newForwarder);
    }

    /**
     * @dev Get all deployed coins
     * @return Array of all coin addresses
     */
    function getAllCoins() external view returns (address[] memory) {
        return allCoins;
    }

    /**
     * @dev Get coins created by a specific creator
     * @param creator Creator address
     * @return Array of coin addresses created by the creator
     */
    function getCoinsByCreator(address creator) external view returns (address[] memory) {
        return creatorCoins[creator];
    }

    /**
     * @dev Get total number of deployed coins
     * @return Total number of coins
     */
    function getTotalCoins() external view returns (uint256) {
        return allCoins.length;
    }

    /**
     * @dev Check if an address is a valid deployed coin
     * @param coin Address to check
     * @return True if the address is a deployed coin
     */
    function isValidCoin(address coin) external view returns (bool) {
        return isDeployedCoin[coin];
    }

    /**
     * @dev Get coins with pagination
     * @param offset Starting index
     * @param limit Maximum number of coins to return
     * @return coins Array of coin addresses
     * @return total Total number of coins
     */
    function getCoinsWithPagination(uint256 offset, uint256 limit) 
        external 
        view 
        returns (address[] memory coins, uint256 total) 
    {
        total = allCoins.length;
        
        if (offset >= total) {
            return (new address[](0), total);
        }
        
        uint256 end = offset + limit;
        if (end > total) {
            end = total;
        }
        
        coins = new address[](end - offset);
        for (uint256 i = offset; i < end; i++) {
            coins[i - offset] = allCoins[i];
        }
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
     * @dev Get the current version of the contract
     */
    function version() external pure returns (string memory) {
        return "1.0.0";
    }

    /**
     * @dev Emergency function to pause new coin creation - only owner
     */
    bool public paused = false;
    
    function setPaused(bool _paused) external onlyOwner {
        paused = _paused;
    }
    
    modifier whenNotPaused() {
        require(!paused, "Factory: contract is paused");
        _;
    }
}
