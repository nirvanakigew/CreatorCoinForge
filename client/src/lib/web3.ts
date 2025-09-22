import { ethers } from "ethers";

export interface WalletState {
  isConnected: boolean;
  address: string | null;
  chainId: number | null;
  balance: string | null;
}

export class Web3Service {
  private provider: ethers.BrowserProvider | null = null;
  private signer: ethers.JsonRpcSigner | null = null;
  private userAddress: string | null = null; // Added to store user address

  constructor() {
    this.checkConnection();
  }

  async checkConnection(): Promise<WalletState> {
    if (!window.ethereum) {
      return {
        isConnected: false,
        address: null,
        chainId: null,
        balance: null,
      };
    }

    try {
      this.provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await this.provider.listAccounts();

      if (accounts.length === 0) {
        return {
          isConnected: false,
          address: null,
          chainId: null,
          balance: null,
        };
      }

      this.signer = await this.provider.getSigner();
      const network = await this.provider.getNetwork();
      const balance = await this.provider.getBalance(accounts[0].address);
      this.userAddress = accounts[0].address; // Store user address

      return {
        isConnected: true,
        address: accounts[0].address,
        chainId: Number(network.chainId),
        balance: ethers.formatEther(balance),
      };
    } catch (error) {
      console.error("Error checking wallet connection:", error);
      return {
        isConnected: false,
        address: null,
        chainId: null,
        balance: null,
      };
    }
  }

  async connectWallet(): Promise<WalletState> {
    if (!window.ethereum) {
      throw new Error("MetaMask is not installed");
    }

    try {
      this.provider = new ethers.BrowserProvider(window.ethereum);
      await this.provider.send("eth_requestAccounts", []);
      this.signer = await this.provider.getSigner();

      const address = await this.signer.getAddress();
      const network = await this.provider.getNetwork();
      const balance = await this.provider.getBalance(address);
      this.userAddress = address; // Store user address

      return {
        isConnected: true,
        address,
        chainId: Number(network.chainId),
        balance: ethers.formatEther(balance),
      };
    } catch (error) {
      console.error("Error connecting wallet:", error);
      throw error;
    }
  }

  async switchToBaseSepolia(): Promise<void> {
    if (!window.ethereum) {
      throw new Error("MetaMask is not installed");
    }

    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: "0x14A34" }], // Base Sepolia chainId
      });
    } catch (switchError: any) {
      // Chain doesn't exist, add it
      if (switchError.code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: "0x14A34",
              chainName: "Base Sepolia",
              nativeCurrency: {
                name: "ETH",
                symbol: "ETH",
                decimals: 18,
              },
              rpcUrls: ["https://sepolia.base.org"],
              blockExplorerUrls: ["https://sepolia-explorer.base.org"],
            },
          ],
        });
      } else {
        throw switchError;
      }
    }
  }

  async initializeSigner(): Promise<void> {
    try {
      if (!window.ethereum) {
        throw new Error("No Web3 provider found. Please install MetaMask.");
      }

      const provider = new ethers.BrowserProvider(window.ethereum);

      // Request account access
      await window.ethereum.request({ method: 'eth_requestAccounts' });

      const signer = await provider.getSigner();
      const address = await signer.getAddress();

      // Check network
      const network = await provider.getNetwork();
      console.log("Connected to network:", network.name, network.chainId);

      this.provider = provider;
      this.signer = signer;
      this.userAddress = address;

      console.log("Web3 initialized with address:", address);
      console.log("Network:", network.name, "Chain ID:", network.chainId);
    } catch (error) {
      console.error("Failed to initialize Web3:", error);
      throw error;
    }
  }

  getSigner(): ethers.JsonRpcSigner {
    if (!this.signer) {
      throw new Error("Wallet not connected");
    }
    return this.signer;
  }

  getProvider(): ethers.BrowserProvider {
    if (!this.provider) {
      throw new Error("Provider not initialized");
    }
    return this.provider;
  }

  // Add a getter for the user's address
  getUserAddress(): string | null {
    return this.userAddress;
  }

  formatEther(value: string | bigint): string {
    return ethers.formatEther(value);
  }

  parseEther(value: string): bigint {
    return ethers.parseEther(value);
  }

  isValidAddress(address: string): boolean {
    return ethers.isAddress(address);
  }
}

declare global {
  interface Window {
    ethereum?: any;
  }
}

export const web3Service = new Web3Service();