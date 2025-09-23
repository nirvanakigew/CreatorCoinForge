import { tradeCoin, TradeParams, getCoin } from "@zoralabs/coins-sdk";
import { parseEther, formatEther, parseUnits, formatUnits, type WalletClient, type PublicClient, type Address, type Account } from "viem";
import { base, baseSepolia } from "viem/chains";

export interface ZoraTradingConfig {
  walletClient: WalletClient;
  publicClient: PublicClient;
  account: Account;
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
      const tradeParameters: TradeParams = {
        sell: { type: "eth" },
        buy: {
          type: "erc20",
          address: creatorCoinAddress,
        },
        amountIn: parseEther(ethAmount),
        slippage,
        sender: this.config.account,
      };

      const receipt = await tradeCoin({
        tradeParameters,
        walletClient: this.config.walletClient,
        account: this.config.account,
        publicClient: this.config.publicClient,
      });

      return {
        hash: receipt.hash,
        amountIn: parseEther(ethAmount),
        amountOut: BigInt(0), // Will be filled from logs
        success: true,
      };
    } catch (error: any) {
      return {
        hash: "",
        amountIn: parseEther(ethAmount),
        amountOut: BigInt(0),
        success: false,
        error: error.message,
      };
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
      const tradeParameters: TradeParams = {
        sell: {
          type: "erc20",
          address: creatorCoinAddress,
        },
        buy: { type: "eth" },
        amountIn: parseEther(tokenAmount),
        slippage,
        sender: this.config.account,
      };

      const receipt = await tradeCoin({
        tradeParameters,
        walletClient: this.config.walletClient,
        account: this.config.account,
        publicClient: this.config.publicClient,
      });

      return {
        hash: receipt.hash,
        amountIn: parseEther(tokenAmount),
        amountOut: BigInt(0), // Will be filled from logs
        success: true,
      };
    } catch (error: any) {
      return {
        hash: "",
        amountIn: parseEther(tokenAmount),
        amountOut: BigInt(0),
        success: false,
        error: error.message,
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
      
      const tradeParameters: TradeParams = {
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
      };

      const receipt = await tradeCoin({
        tradeParameters,
        walletClient: this.config.walletClient,
        account: this.config.account,
        publicClient: this.config.publicClient,
      });

      return {
        hash: receipt.hash,
        amountIn: BigInt(parseFloat(usdcAmount) * 10 ** 6),
        amountOut: BigInt(0),
        success: true,
      };
    } catch (error: any) {
      return {
        hash: "",
        amountIn: BigInt(parseFloat(usdcAmount) * 10 ** 6),
        amountOut: BigInt(0),
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get trading quote for ETH to Creator Coin
   */
  async getETHToTokenQuote(
    creatorCoinAddress: Address,
    ethAmount: string,
    slippage: number = 0.05
  ): Promise<TradeQuote | null> {
    try {
      // This would typically call a price oracle or DEX for quotes
      // For now, we'll estimate based on typical bonding curve math
      const amountIn = parseEther(ethAmount);
      const estimatedAmountOut = amountIn * BigInt(1000); // Rough 1:1000 ratio
      
      return {
        amountIn,
        amountOut: estimatedAmountOut,
        slippage,
        fees: {
          platform: amountIn * BigInt(100) / BigInt(10000), // 1%
          creator: amountIn * BigInt(200) / BigInt(10000), // 2%
        },
        priceImpact: 0.5, // Estimated 0.5% price impact
      };
    } catch (error) {
      console.error("Error getting quote:", error);
      return null;
    }
  }

  /**
   * Get trading quote for Creator Coin to ETH
   */
  async getTokenToETHQuote(
    creatorCoinAddress: Address,
    tokenAmount: string,
    slippage: number = 0.15
  ): Promise<TradeQuote | null> {
    try {
      const amountIn = parseEther(tokenAmount);
      const estimatedAmountOut = amountIn / BigInt(1000); // Rough 1000:1 ratio
      
      return {
        amountIn,
        amountOut: estimatedAmountOut,
        slippage,
        fees: {
          platform: estimatedAmountOut * BigInt(100) / BigInt(10000), // 1%
          creator: estimatedAmountOut * BigInt(200) / BigInt(10000), // 2%
        },
        priceImpact: 0.5,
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
      
      // Check if we can get coin data from Zora
      const coinData = await getCoin({
        address: tokenAddress,
        chain: chainId,
      });
      
      return !!coinData.data?.zora20Token;
    } catch (error) {
      // If it's not a Zora coin, we can still trade it as an ERC20
      // with ETH/USDC using the SDK
      return true;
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
  account?: Address
): ZoraTradingService | null {
  if (!walletClient || !publicClient || !account) {
    return null;
  }

  return new ZoraTradingService({
    walletClient,
    publicClient,
    account,
  });
}

// Export utility functions
export { formatEther, parseEther } from "viem";