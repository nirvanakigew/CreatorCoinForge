import { ethers, Contract } from "ethers";
import { web3Service } from "./web3";

// Contract ABIs - simplified for demo, would be generated from compiled contracts
export const CREATOR_COIN_ABI = [
  "function initialize(string name, string symbol, string mediaURI, address creator, uint16 creatorFeeBps, uint16 protocolFeeBps, address protocolTreasury, address trustedForwarder, uint256 initialSupply)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function transferFrom(address from, address to, uint256 amount) returns (bool)",
  "function balanceOf(address account) view returns (uint256)",
  "function totalSupply() view returns (uint256)",
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function claimRewards()",
  "function updateMediaURI(string newURI)",
  "function unclaimedRewards(address account) view returns (uint256)",
  "function creator() view returns (address)",
  "function mediaURI() view returns (string)",
  "function creatorFeeBps() view returns (uint16)",
  "function protocolFeeBps() view returns (uint16)",
  "event Transfer(address indexed from, address indexed to, uint256 value)",
  "event RewardsClaimed(address indexed by, uint256 amount)",
  "event MediaURIUpdated(string newURI)"
];

export const CREATOR_COIN_FACTORY_ABI = [
  "function initialize(address logic, address forwarder, address protocolTreasury, uint16 feeBps)",
  "function createCreatorCoin(string name, string symbol, string mediaURI, uint16 creatorFeeBps, uint256 initialSupply) returns (address)",
  "function getAllCoins() view returns (address[])",
  "function setProtocolFee(uint16 newFeeBps, address newTreasury)",
  "function protocolFeeBps() view returns (uint16)",
  "function protocolTreasury() view returns (address)",
  "event CreatorCoinDeployed(address indexed creator, address coin, string name, string symbol, string mediaURI)"
];

// Contract addresses - deployed addresses
export const CONTRACT_ADDRESSES = {
  BASE_SEPOLIA: {
    FACTORY: import.meta.env.VITE_FACTORY_ADDRESS || "0x93f05c8B10366DA2ECE8A34eAacAe3493c5295f7",
    LOGIC: import.meta.env.VITE_LOGIC_ADDRESS || "0xF4948E15136D08DCf76355C4CA8413b60741B38B",
  },
  SEPOLIA: {
    FACTORY: import.meta.env.VITE_SEPOLIA_FACTORY_ADDRESS || "0x0000000000000000000000000000000000000000",
    LOGIC: import.meta.env.VITE_SEPOLIA_LOGIC_ADDRESS || "0x0000000000000000000000000000000000000000",
  }
};

export interface CreateCoinParams {
  name: string;
  symbol: string;
  mediaURI: string;
  creatorFeeBps: number;
  initialSupply: string;
}

export interface CoinInfo {
  address: string;
  name: string;
  symbol: string;
  mediaURI: string;
  creator: string;
  creatorFeeBps: number;
  protocolFeeBps: number;
  totalSupply: string;
  balance: string;
  unclaimedRewards: string;
}

// Define interface for gas estimation parameters
export interface GasEstimateParams {
  name: string;
  symbol: string;
  mediaURI: string;
  creatorFeeBps: number;
  initialSupply: string;
}

export class ContractService {
  private async getFactoryContract(): Promise<Contract> {
    try {
      let signer = web3Service.getSigner();
      if (!signer) {
        console.log("Signer not available, initializing...");
        await web3Service.initializeSigner();
        signer = web3Service.getSigner();
      }
      const factoryAddress = CONTRACT_ADDRESSES.BASE_SEPOLIA.FACTORY;
      console.log("Creating factory contract with address:", factoryAddress);
      return new Contract(factoryAddress, CREATOR_COIN_FACTORY_ABI, signer);
    } catch (error) {
      console.error("Error creating factory contract:", error);
      throw new Error(`Failed to initialize factory contract: ${error}`);
    }
  }

  private async getCoinContract(address: string): Promise<Contract> {
    try {
      const signer = web3Service.getSigner();
      return new Contract(address, CREATOR_COIN_ABI, signer);
    } catch (error) {
      // If signer not initialized, try to initialize it
      await web3Service.initializeSigner();
      const signer = web3Service.getSigner();
      return new Contract(address, CREATOR_COIN_ABI, signer);
    }
  }

  async createCreatorCoin(params: CreateCoinParams): Promise<string> {
    try {
      const factory = await this.getFactoryContract();
      const initialSupplyWei = ethers.parseEther(params.initialSupply);

      // Get coins before deployment to compare after
      const coinsBefore = await factory.getAllCoins();
      console.log("Coins before deployment:", coinsBefore.length);

      const tx = await factory.createCreatorCoin(
        params.name,
        params.symbol,
        params.mediaURI,
        params.creatorFeeBps,
        initialSupplyWei
      );

      console.log("Transaction submitted:", tx.hash);
      const receipt = await tx.wait();
      console.log("Transaction confirmed in block:", receipt.blockNumber);

      // Method 1: Try to parse events from receipt
      for (const log of receipt.logs) {
        try {
          const parsedLog = factory.interface.parseLog({
            topics: log.topics,
            data: log.data
          });

          if (parsedLog && parsedLog.name === "CreatorCoinDeployed") {
            console.log("Found CreatorCoinDeployed event:", parsedLog.args);
            return parsedLog.args.coin;
          }
        } catch (e) {
          // Skip logs that can't be parsed by this interface
          continue;
        }
      }

      // Method 2: Compare coins before and after
      console.log("Event parsing failed, comparing coin arrays...");
      const coinsAfter = await factory.getAllCoins();
      console.log("Coins after deployment:", coinsAfter.length);

      if (coinsAfter.length > coinsBefore.length) {
        // Find the new coin by comparing arrays
        const newCoins = coinsAfter.filter((coin: string) => !coinsBefore.includes(coin));
        if (newCoins.length > 0) {
          console.log("Found new coin:", newCoins[0]);
          return newCoins[0];
        }
      }

      // Method 3: Use the last coin in the array
      if (coinsAfter.length > 0) {
        const lastCoin = coinsAfter[coinsAfter.length - 1];
        console.log("Using last coin from array:", lastCoin);
        return lastCoin;
      }

      throw new Error("Failed to get deployed coin address from transaction");
    } catch (error) {
      console.error("Error creating creator coin:", error);
      throw error;
    }
  }

  async estimateGasForCoinCreation(params: GasEstimateParams): Promise<string> {
    try {
      const factory = await this.getFactoryContract();
      const initialSupplyWei = ethers.parseEther(params.initialSupply);

      const gasLimit = await factory.createCreatorCoin.estimateGas(
        params.name,
        params.symbol,
        params.mediaURI,
        params.creatorFeeBps,
        initialSupplyWei
      );

      // Get current gas price
      const provider = await web3Service.getProvider();
      const feeData = await provider.getFeeData();

      // Use maxFeePerGas if available (EIP-1559), otherwise use gasPrice
      const gasPrice = feeData.maxFeePerGas || feeData.gasPrice || ethers.parseUnits("20", "gwei");

      // Calculate total cost (gas limit * gas price)
      const totalCostWei = gasLimit * gasPrice;

      // Add 50% buffer for safety (Base Sepolia can have gas price fluctuations)
      const totalCostWithBuffer = totalCostWei * BigInt(150) / BigInt(100);

      return ethers.formatEther(totalCostWithBuffer);
    } catch (error) {
      console.error("Error estimating gas:", error);
      return "0.02"; // Higher fallback estimate for Base Sepolia
    }
  }

  async getAllCoins(): Promise<string[]> {
    try {
      const factory = await this.getFactoryContract();
      return await factory.getAllCoins();
    } catch (error) {
      console.error("Error getting all coins:", error);
      throw error;
    }
  }

  async getCoinInfo(address: string, userAddress?: string): Promise<CoinInfo> {
    try {
      const coin = await this.getCoinContract(address);

      const [name, symbol, mediaURI, creator, creatorFeeBps, protocolFeeBps, totalSupply] = await Promise.all([
        coin.name(),
        coin.symbol(),
        coin.mediaURI(),
        coin.creator(),
        coin.creatorFeeBps(),
        coin.protocolFeeBps(),
        coin.totalSupply()
      ]);

      let balance = "0";
      let unclaimedRewards = "0";

      if (userAddress) {
        [balance, unclaimedRewards] = await Promise.all([
          coin.balanceOf(userAddress),
          coin.unclaimedRewards(userAddress)
        ]);
      }

      return {
        address,
        name,
        symbol,
        mediaURI,
        creator,
        creatorFeeBps: Number(creatorFeeBps),
        protocolFeeBps: Number(protocolFeeBps),
        totalSupply: ethers.formatEther(totalSupply),
        balance: ethers.formatEther(balance),
        unclaimedRewards: ethers.formatEther(unclaimedRewards),
      };
    } catch (error) {
      console.error("Error getting coin info:", error);
      throw error;
    }
  }

  async claimRewards(coinAddress: string): Promise<string> {
    try {
      const coin = await this.getCoinContract(coinAddress);
      const tx = await coin.claimRewards();
      await tx.wait();
      return tx.hash;
    } catch (error) {
      console.error("Error claiming rewards:", error);
      throw error;
    }
  }

  async transferTokens(coinAddress: string, to: string, amount: string): Promise<string> {
    try {
      const coin = await this.getCoinContract(coinAddress);
      const amountWei = ethers.parseEther(amount);
      const tx = await coin.transfer(to, amountWei);
      await tx.wait();
      return tx.hash;
    } catch (error) {
      console.error("Error transferring tokens:", error);
      throw error;
    }
  }

  async updateMediaURI(coinAddress: string, newURI: string): Promise<string> {
    try {
      const coin = await this.getCoinContract(coinAddress);
      const tx = await coin.updateMediaURI(newURI);
      await tx.wait();
      return tx.hash;
    } catch (error) {
      console.error("Error updating media URI:", error);
      throw error;
    }
  }
}

export const contractService = new ContractService();