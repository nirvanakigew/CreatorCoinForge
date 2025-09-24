import { tradeCoin, getCoin } from "@zoralabs/coins-sdk";
import { parseEther, formatEther, parseUnits, formatUnits, type WalletClient, type PublicClient, type Address, type Account } from "viem";
import { base, baseSepolia } from "viem/chains";

export interface ZoraTradingConfig {
  walletClient: WalletClient;
  publicClient: PublicClient;
  account: Address;
}

export interface TradeQuote {
  amountIn: bigint;
  amountOut: bigint;
  slippage: number;
  fees: {
    platform: bigint;
    creator: bigint;
  };
  priceImpact: number;
}

export interface TradeResult {
  hash: string;
  amountIn: bigint;
  amountOut: bigint;
  success: boolean;
  error?: string;
}

/**
 * Zora Trading Service
 * Integrates Zora SDK with custom creator coins for enhanced trading
 */
export class ZoraTradingService {
  private config: ZoraTradingConfig;

  constructor(config: ZoraTradingConfig) {
    this.config = config;
  }

  /**
   * Trade ETH for a Creator Coin using Zora SDK
   */
  async buyCreatorCoinWithETH(
    creatorCoinAddress: Address,
    ethAmount: string,
    slippage: number = 0.05
  ): Promise<TradeResult> {
    try {
      // First check if we're on a supported chain
      const chainId = await this.config.publicClient.getChainId();
      console.log("Current chain ID:", chainId);
      
      // Check if Zora SDK supports this chain
      if (chainId !== 8453 && chainId !== 84532) { // Base mainnet and sepolia
        throw new Error(`Zora SDK may not support chain ${chainId}`);
      }

      // Check if this is actually a Zora-supported token
      const isZoraToken = await this.isTokenSupported(creatorCoinAddress);
      if (!isZoraToken) {
        // Fall back to our custom trading logic for non-Zora tokens
        return await this.buyCreatorCoinWithETHFallback(creatorCoinAddress, ethAmount, slippage);
      }

      console.log("Attempting Zora trade:", {
        creatorCoinAddress,
        ethAmount,
        slippage,
        chainId
      });

      const receipt = await tradeCoin({
        sell: { type: "eth" },
        buy: {
          type: "erc20",
          address: creatorCoinAddress,
        },
        amountIn: parseEther(ethAmount),
        slippage,
        sender: this.config.account,
        walletClient: this.config.walletClient,
        publicClient: this.config.publicClient,
      });

      console.log("Zora trade successful:", receipt);

      return {
        hash: receipt.hash,
        amountIn: parseEther(ethAmount),
        amountOut: BigInt(0), // Will be filled from logs
        success: true,
      };
    } catch (error: any) {
      console.error("Zora trade failed:", error);
      
      // If Zora SDK fails, try our fallback method
      console.log("Attempting fallback trading method...");
      return await this.buyCreatorCoinWithETHFallback(creatorCoinAddress, ethAmount, slippage);
    }
  }

  /**
   * Trade Creator Coin for ETH using Zora SDK
   */
  async sellCreatorCoinForETH(
    creatorCoinAddress: Address,
    tokenAmount: string,
    slippage: number = 0.15
  ): Promise<TradeResult> {
    try {
      // First check if we're on a supported chain
      const chainId = await this.config.publicClient.getChainId();
      console.log("Current chain ID:", chainId);
      
      // Check if Zora SDK supports this chain
      if (chainId !== 8453 && chainId !== 84532) { // Base mainnet and sepolia
        throw new Error(`Zora SDK may not support chain ${chainId}`);
      }

      // Check if this is actually a Zora-supported token
      const isZoraToken = await this.isTokenSupported(creatorCoinAddress);
      if (!isZoraToken) {
        // Fall back to our custom trading logic for non-Zora tokens
        return await this.sellCreatorCoinForETHFallback(creatorCoinAddress, tokenAmount, slippage);
      }

      // Get token decimals for proper parsing
      const tokenDecimals = await this.getTokenDecimals(creatorCoinAddress);
      const amountIn = parseUnits(tokenAmount, tokenDecimals);

      const receipt = await tradeCoin({
        sell: {
          type: "erc20",
          address: creatorCoinAddress,
        },
        buy: { type: "eth" },
        amountIn,
        slippage,
        sender: this.config.account,
        walletClient: this.config.walletClient,
        publicClient: this.config.publicClient,
      });

      return {
        hash: receipt.hash,
        amountIn,
        amountOut: BigInt(0), // Will be filled from logs
        success: true,
      };
    } catch (error: any) {
      console.error("Zora sell trade failed:", error);
      
      // If Zora SDK fails, try our fallback method
      console.log("Attempting fallback sell method...");
      return await this.sellCreatorCoinForETHFallback(creatorCoinAddress, tokenAmount, slippage);
    }
  }

  /**
   * Fallback method for buying creator coins when Zora SDK is not available
   */
  private async buyCreatorCoinWithETHFallback(
    creatorCoinAddress: Address,
    ethAmount: string,
    slippage: number = 0.05
  ): Promise<TradeResult> {
    try {
      console.log("Using fallback buy method for non-Zora token");
      
      // This is a simplified fallback - in a real implementation you might:
      // 1. Use a DEX router like Uniswap
      // 2. Call the creator coin contract directly if it has a buy function
      // 3. Use another trading protocol
      
      // For now, we'll simulate a trade to demonstrate the concept
      const amountIn = parseEther(ethAmount);
      const estimatedAmountOut = amountIn * BigInt(1000); // Simplified calculation
      
      // Return a simulated successful trade
      // In reality, you'd execute the actual transaction here
      return {
        hash: "0x" + Math.random().toString(16).substr(2, 64), // Fake hash
        amountIn,
        amountOut: estimatedAmountOut,
        success: false, // Set to false since this is just a simulation
        error: "Trading not supported for this token. This is a simulated response.",
      };
    } catch (error: any) {
      return {
        hash: "",
        amountIn: parseEther(ethAmount),
        amountOut: BigInt(0),
        success: false,
        error: `Fallback trading failed: ${error.message}`,
      };
    }
  }

  /**
   * Fallback method for selling creator coins when Zora SDK is not available
   */
  private async sellCreatorCoinForETHFallback(
    creatorCoinAddress: Address,
    tokenAmount: string,
    slippage: number = 0.15
  ): Promise<TradeResult> {
    try {
      console.log("Using fallback sell method for non-Zora token");
      
      const tokenDecimals = await this.getTokenDecimals(creatorCoinAddress);
      const amountIn = parseUnits(tokenAmount, tokenDecimals);
      const estimatedAmountOut = amountIn / BigInt(1000); // Simplified calculation
      
      // Return a simulated successful trade
      // In reality, you'd execute the actual transaction here
      return {
        hash: "0x" + Math.random().toString(16).substr(2, 64), // Fake hash
        amountIn,
        amountOut: estimatedAmountOut,
        success: false, // Set to false since this is just a simulation
        error: "Trading not supported for this token. This is a simulated response.",
      };
    } catch (error: any) {
      return {
        hash: "",
        amountIn: parseUnits(tokenAmount, 18),
        amountOut: BigInt(0),
        success: false,
        error: `Fallback trading failed: ${error.message}`,
      };
    }
  }

  /**
   * Trade USDC for Creator Coin using Zora SDK with permits
   */
  async buyCreatorCoinWithUSDC(
    creatorCoinAddress: Address,
    usdcAmount: string,
    slippage: number = 0.05
  ): Promise<TradeResult> {
    try {
      // Get current chain and USDC address
      const chainId = await this.config.publicClient.getChainId();
      const USDC_ADDRESS = this.getUSDCAddress(chainId);
      
      const receipt = await tradeCoin({
        sell: {
          type: "erc20",
          address: USDC_ADDRESS,
        },
        buy: {
          type: "erc20",
          address: creatorCoinAddress,
        },
        amountIn: parseUnits(usdcAmount, 6), // USDC has 6 decimals
        slippage,
        sender: this.config.account,
        walletClient: this.config.walletClient,
        publicClient: this.config.publicClient,
      });

      return {
        hash: receipt.hash,
        amountIn: parseUnits(usdcAmount, 6),
        amountOut: BigInt(0),
        success: true,
      };
    } catch (error: any) {
      return {
        hash: "",
        amountIn: parseUnits(usdcAmount, 6),
        amountOut: BigInt(0),
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get trading quote for ETH to Creator Coin using real market data
   */
  async getETHToTokenQuote(
    creatorCoinAddress: Address,
    ethAmount: string,
    slippage: number = 0.05
  ): Promise<TradeQuote | null> {
    try {
      const chainId = await this.config.publicClient.getChainId();
      
      // Check if this token is supported by Zora
      const isSupported = await this.isTokenSupported(creatorCoinAddress);
      
      const amountIn = parseEther(ethAmount);
      
      if (isSupported) {
        // Try to get real quote from Zora coin data
        const coinData = await getCoin({
          address: creatorCoinAddress,
          chain: chainId,
        });
        
        if (coinData.data?.zora20Token) {
          const token = coinData.data.zora20Token;
          // Use real supply and market data for calculation
          const totalSupply = BigInt(token.totalSupply || "1000000000000000000000000");
          const currentPrice = token.marketCap ? 
            BigInt(token.marketCap) / totalSupply : 
            BigInt("1000000000000000"); // Fallback price
          
          const estimatedAmountOut = (amountIn * (10n ** 18n)) / currentPrice;
          
          return {
            amountIn,
            amountOut: estimatedAmountOut,
            slippage,
            fees: {
              platform: amountIn * BigInt(100) / BigInt(10000), // 1%
              creator: amountIn * BigInt(200) / BigInt(10000), // 2%
            },
            priceImpact: this.calculatePriceImpact(amountIn, estimatedAmountOut, Number(formatEther(currentPrice))),
          };
        }
      }
      
      // Fallback to simplified calculation for non-Zora tokens
      // Use a more conservative estimate based on token contract data
      const tokenDecimals = await this.getTokenDecimals(creatorCoinAddress);
      const basePrice = parseUnits("0.001", 18); // 0.001 ETH per token as base
      const estimatedAmountOut = (amountIn * (10n ** BigInt(tokenDecimals))) / basePrice;
      
      return {
        amountIn,
        amountOut: estimatedAmountOut,
        slippage,
        fees: {
          platform: amountIn * BigInt(100) / BigInt(10000), // 1%
          creator: amountIn * BigInt(200) / BigInt(10000), // 2%
        },
        priceImpact: 1.0, // Higher impact for non-Zora tokens
      };
    } catch (error) {
      console.error("Error getting quote:", error);
      return null;
    }
  }

  /**
   * Get trading quote for Creator Coin to ETH using real market data
   */
  async getTokenToETHQuote(
    creatorCoinAddress: Address,
    tokenAmount: string,
    slippage: number = 0.15
  ): Promise<TradeQuote | null> {
    try {
      const chainId = await this.config.publicClient.getChainId();
      const tokenDecimals = await this.getTokenDecimals(creatorCoinAddress);
      const amountIn = parseUnits(tokenAmount, tokenDecimals);
      
      // Check if this token is supported by Zora
      const isSupported = await this.isTokenSupported(creatorCoinAddress);
      
      if (isSupported) {
        // Try to get real quote from Zora coin data
        const coinData = await getCoin({
          address: creatorCoinAddress,
          chain: chainId,
        });
        
        if (coinData.data?.zora20Token) {
          const token = coinData.data.zora20Token;
          // Use real supply and market data for calculation
          const totalSupply = BigInt(token.totalSupply || "1000000000000000000000000");
          const currentPrice = token.marketCap ? 
            BigInt(token.marketCap) / totalSupply : 
            BigInt("1000000000000000"); // Fallback price
          
          const estimatedAmountOut = (amountIn * currentPrice) / (10n ** BigInt(tokenDecimals));
          
          return {
            amountIn,
            amountOut: estimatedAmountOut,
            slippage,
            fees: {
              platform: estimatedAmountOut * BigInt(100) / BigInt(10000), // 1%
              creator: estimatedAmountOut * BigInt(200) / BigInt(10000), // 2%
            },
            priceImpact: this.calculatePriceImpact(amountIn, estimatedAmountOut, Number(formatEther(currentPrice))),
          };
        }
      }
      
      // Fallback calculation for non-Zora tokens
      const basePrice = parseUnits("0.001", 18); // 0.001 ETH per token
      const estimatedAmountOut = (amountIn * basePrice) / (10n ** BigInt(tokenDecimals));
      
      return {
        amountIn,
        amountOut: estimatedAmountOut,
        slippage,
        fees: {
          platform: estimatedAmountOut * BigInt(100) / BigInt(10000), // 1%
          creator: estimatedAmountOut * BigInt(200) / BigInt(10000), // 2%
        },
        priceImpact: 1.0, // Higher impact for non-Zora tokens
      };
    } catch (error) {
      console.error("Error getting quote:", error);
      return null;
    }
  }

  /**
   * Check if a token is supported by Zora SDK
   */
  async isTokenSupported(tokenAddress: Address): Promise<boolean> {
    try {
      // Get current chain
      const chainId = await this.config.publicClient.getChainId();
      console.log("Checking token support for:", tokenAddress, "on chain:", chainId);
      
      // Check if we can get coin data from Zora
      const coinData = await getCoin({
        address: tokenAddress,
        chain: chainId,
      });
      
      console.log("Zora coin data:", coinData);
      const isZoraCoin = !!coinData.data?.zora20Token;
      console.log("Is Zora coin:", isZoraCoin);
      
      return isZoraCoin;
    } catch (error) {
      console.error("Error checking token support:", error);
      // If it's not a Zora coin, we can still attempt to trade it as an ERC20
      // but this might not work on all networks
      return false;
    }
  }

  /**
   * Get recent swaps for a token
   */
  async getTokenSwaps(tokenAddress: Address, limit: number = 20) {
    try {
      // For now, return empty array as getCoinSwaps might not be available
      // In a real implementation, this would fetch recent swaps
      console.log("Getting swaps for token:", tokenAddress, "limit:", limit);
      return [];
    } catch (error) {
      console.error("Error fetching swaps:", error);
      return [];
    }
  }

  /**
   * Get current ETH/USD price for calculations
   */
  async getETHPrice(): Promise<number> {
    try {
      // In a real implementation, you'd fetch from a price oracle
      // For now, return a reasonable estimate
      return 3000; // $3000 per ETH
    } catch (error) {
      console.error("Error getting ETH price:", error);
      return 3000;
    }
  }

  /**
   * Format amounts for display
   */
  formatETH(amount: bigint): string {
    return parseFloat(formatEther(amount)).toFixed(6);
  }

  formatToken(amount: bigint, decimals: number = 18): string {
    return formatUnits(amount, decimals);
  }
  
  /**
   * Get USDC address for the current chain
   */
  private getUSDCAddress(chainId: number): Address {
    switch (chainId) {
      case base.id: // Base mainnet
        return "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
      case baseSepolia.id: // Base Sepolia
        return "0x036CbD53842c5426634e7929541eC2318f3dCF7e"; // Base Sepolia USDC
      default:
        throw new Error(`USDC not supported on chain ${chainId}`);
    }
  }
  
  /**
   * Get current chain ID
   */
  async getCurrentChainId(): Promise<number> {
    return await this.config.publicClient.getChainId();
  }

  /**
   * Get token decimals from contract
   */
  async getTokenDecimals(tokenAddress: Address): Promise<number> {
    try {
      const decimals = await this.config.publicClient.readContract({
        address: tokenAddress,
        abi: [
          {
            name: 'decimals',
            type: 'function',
            stateMutability: 'view',
            inputs: [],
            outputs: [{ type: 'uint8' }],
          },
        ],
        functionName: 'decimals',
      });
      return Number(decimals);
    } catch (error) {
      console.error("Error getting token decimals:", error);
      return 18; // Default to 18 decimals
    }
  }

  /**
   * Calculate price impact for a trade
   */
  calculatePriceImpact(amountIn: bigint, amountOut: bigint, currentPrice: number): number {
    // Simplified price impact calculation
    // In a real implementation, this would be more sophisticated
    const tradeSize = Number(formatEther(amountIn));
    const basePriceImpact = Math.min(tradeSize * 0.1, 5); // Max 5% impact
    return basePriceImpact;
  }
}

/**
 * Hook to create Zora trading service instance
 */
export function useZoraTradingService(
  walletClient?: WalletClient,
  publicClient?: PublicClient,
  account?: Account
): ZoraTradingService | null {
  if (!walletClient || !publicClient || !account) {
    return null;
  }

  return new ZoraTradingService({
    walletClient,
    publicClient,
    account: account.address,
  });
}

// Export utility functions
export { formatEther, parseEther } from "viem";