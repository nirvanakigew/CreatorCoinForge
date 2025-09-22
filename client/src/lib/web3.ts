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
    if (!window.ethereum) {
      throw new Error("No wallet provider found");
    }
    
    this.provider = new ethers.BrowserProvider(window.ethereum);
    this.signer = await this.provider.getSigner();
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
