import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useAccount, useWalletClient, usePublicClient, useBalance } from "wagmi";
import Layout from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { type CreatorCoin } from "@shared/schema";
import { ipfsService } from "@/lib/ipfs";
import { useZoraTradingService, type TradeResult } from "@/lib/zora-trading";
import {
  Heart,
  MessageCircle,
  Share,
  ImageIcon,
  DollarSign,
  ArrowUpDown,
  ExternalLink,
  Copy,
  TrendingUp,
  TrendingDown,
  Wallet,
} from "lucide-react";
import Comments from "@/components/Comments";

export default function CoinDetails() {
  const { address: contractAddress } = useParams();
  const [coin, setCoin] = useState<CreatorCoin | null>(null);
  const [loading, setLoading] = useState(true);
  const [tradeAmount, setTradeAmount] = useState("");
  const [activeTab, setActiveTab] = useState<"buy" | "sell">("buy");
  const [commentsTab, setCommentsTab] = useState("comments");
  const [isTrading, setIsTrading] = useState(false);
  const [quoteAmount, setQuoteAmount] = useState("0");
  const { toast } = useToast();

  // Wallet connectivity
  const { address: userAddress, isConnected } = useAccount();
  const { data: walletClient } = useWalletClient();
  const publicClient = usePublicClient();

  // Balance queries
  const { data: ethBalance, refetch: refetchEthBalance } = useBalance({
    address: userAddress,
    query: { enabled: !!userAddress && isConnected }
  });
  
  const { data: tokenBalance, refetch: refetchTokenBalance } = useBalance({
    address: userAddress,
    token: contractAddress as `0x${string}`,
    query: { enabled: !!userAddress && isConnected && !!contractAddress }
  });

  // Zora Trading Service
  const zoraTradingService = useZoraTradingService(
    walletClient,
    publicClient,
    userAddress ? { address: userAddress } : undefined
  );

  // Fetch coin data with error handling
  const { data: coinData, isLoading: queryLoading, error: coinError, isError } = useQuery<CreatorCoin>({
    queryKey: [`/api/coins/${contractAddress}`],
    queryFn: async () => {
      const response = await fetch(`/api/coins/${contractAddress}`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    },
    enabled: !!contractAddress,
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    staleTime: 30000,
  });

  useEffect(() => {
    if (coinData) {
      setCoin(coinData);
      setLoading(false);
    } else if (isError && coinError) {
      // Provide fallback data when API fails
      const fallbackCoin: CreatorCoin = {
        id: contractAddress as string,
        contractAddress: contractAddress as string,
        name: "Loading...",
        symbol: "...",
        creatorAddress: "0x0000000000000000000000000000000000000000",
        description: "Loading coin data...",
        mediaURI: "ipfs://placeholder",
        initialSupply: "1000000",
        currentPrice: "0.001",
        marketCap: "1000",
        holders: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
        creatorFeeBps: 200,
        volume24h: "100",
      };
      setCoin(fallbackCoin);
      setLoading(false);

      toast({
        title: "Error Loading Data", 
        description: "Failed to fetch coin information. Showing placeholder data.",
        variant: "destructive",
      });
    } else {
      setLoading(queryLoading);
    }
  }, [coinData, coinError, isError, queryLoading, contractAddress, toast]);

  const handleCopyAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    toast({
      title: "Copied to clipboard",
      description: "Address copied successfully",
    });
  };

  // Trading mutation
  const tradeMutation = useMutation({
    mutationFn: async ({ amount, type }: { amount: string; type: "buy" | "sell" }) => {
      if (!zoraTradingService || !contractAddress) {
        throw new Error("Trading service not available");
      }

      if (type === "buy") {
        return await zoraTradingService.buyCreatorCoinWithETH(contractAddress as `0x${string}`, amount);
      } else {
        return await zoraTradingService.sellCreatorCoinForETH(contractAddress as `0x${string}`, amount);
      }
    },
    onSuccess: async (result: TradeResult) => {
      if (result.success) {
        // Invalidate queries to refresh data
        queryClient.invalidateQueries({ queryKey: [`/api/coins/${contractAddress}`] });
        queryClient.invalidateQueries({ queryKey: ["/api/coins"] });
        
        // Refresh balances
        refetchEthBalance();
        refetchTokenBalance();
        
        // Get chain-aware explorer URL
        const getExplorerUrl = (chainId: number, hash: string) => {
          switch (chainId) {
            case 8453: // Base mainnet
              return `https://basescan.org/tx/${hash}`;
            case 84532: // Base Sepolia
              return `https://sepolia.basescan.org/tx/${hash}`;
            default:
              return `https://basescan.org/tx/${hash}`;
          }
        };
        
        const chainId = await publicClient?.getChainId() || 8453;
        const explorerUrl = getExplorerUrl(chainId, result.hash);
        toast({
          title: "Trade Successful!",
          description: (
            <div className="space-y-1">
              <div>Transaction confirmed</div>
              <a 
                href={explorerUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-blue-500 hover:text-blue-600 underline text-xs"
              >
                View on explorer →
              </a>
            </div>
          ),
          variant: "default",
        });
        setTradeAmount("");
        setQuoteAmount("0");
      } else {
        toast({
          title: "Trade Failed",
          description: result.error || "Unknown error occurred",
          variant: "destructive",
        });
      }
      setIsTrading(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Trade Error",
        description: error.message,
        variant: "destructive",
      });
      setIsTrading(false);
    }
  });

  const handleTrade = async () => {
    if (!isConnected) {
      toast({
        title: "Wallet Not Connected",
        description: "Please connect your wallet to trade",
        variant: "destructive",
      });
      return;
    }

    if (!tradeAmount || parseFloat(tradeAmount) <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid trade amount",
        variant: "destructive",
      });
      return;
    }

    setIsTrading(true);
    tradeMutation.mutate({ amount: tradeAmount, type: activeTab });
  };

  // Get trading quote when amount changes
  useEffect(() => {
    const getQuote = async () => {
      if (!zoraTradingService || !tradeAmount || !contractAddress) {
        setQuoteAmount("0");
        return;
      }

      try {
        if (activeTab === "buy") {
          const quote = await zoraTradingService.getETHToTokenQuote(
            contractAddress as `0x${string}`,
            tradeAmount
          );
          if (quote) {
            setQuoteAmount(zoraTradingService.formatToken(quote.amountOut));
          }
        } else {
          const quote = await zoraTradingService.getTokenToETHQuote(
            contractAddress as `0x${string}`,
            tradeAmount
          );
          if (quote) {
            setQuoteAmount(zoraTradingService.formatETH(quote.amountOut));
          }
        }
      } catch (error) {
        console.error("Error getting quote:", error);
        setQuoteAmount("0");
      }
    };

    const timeoutId = setTimeout(getQuote, 500); // Debounce
    return () => clearTimeout(timeoutId);
  }, [tradeAmount, activeTab, zoraTradingService, contractAddress]);

  if (loading || !coin) {
    return (
      <Layout>
        <div className="min-h-screen bg-gray-50 flex">
          <div className="flex-1 bg-white flex items-center justify-center">
            <div className="animate-pulse w-full max-w-lg mx-8">
              <div className="aspect-square bg-gray-200 rounded-lg"></div>
            </div>
          </div>
          <div className="w-96 bg-white border-l border-gray-200">
            <div className="p-6 space-y-4">
              <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
              <div className="h-8 bg-gray-200 rounded animate-pulse"></div>
              <div className="h-20 bg-gray-200 rounded animate-pulse"></div>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  const currentPrice = parseFloat(coin.currentPrice || "0.0084");
  const estimatedReceive = tradeAmount ? (parseFloat(tradeAmount) / currentPrice).toFixed(0) : "0";
  const quickBuyAmounts = ["0.001", "0.01", "0.1", "1"];

  return (
    <Layout>
      <div className="min-h-screen bg-gray-50 flex">
        {/* Left Side - Image Panel */}
        <div className="flex-1 bg-white flex items-center justify-center p-8">
          <div className="max-w-lg w-full">
            {/* Main Image */}
            <div className="relative">
              {coin.mediaURI && coin.mediaURI !== 'ipfs://placeholder' ? (
                <img
                  src={ipfsService.getGatewayUrl(coin.mediaURI)}
                  alt={coin.name}
                  className="w-full aspect-square rounded-lg object-cover shadow-lg"
                />
              ) : (
                <div className="w-full aspect-square bg-gradient-to-br from-blue-400 via-purple-500 to-pink-500 rounded-lg flex items-center justify-center shadow-lg">
                  <ImageIcon className="w-24 h-24 text-white opacity-50" />
                </div>
              )}
            </div>

            {/* Action Icons */}
            <div className="flex items-center justify-center space-x-6 mt-6">
              <Button variant="ghost" size="sm" className="text-gray-500 hover:text-red-500">
                <Heart className="w-5 h-5" />
              </Button>
              <Button variant="ghost" size="sm" className="text-gray-500 hover:text-blue-500">
                <MessageCircle className="w-5 h-5" />
              </Button>
              <Button variant="ghost" size="sm" className="text-gray-500 hover:text-green-500">
                <Share className="w-5 h-5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-500 hover:text-purple-500"
                onClick={() => window.open(`https://sepolia-explorer.base.org/address/${coin.contractAddress}`, '_blank')}
              >
                <ExternalLink className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>

        {/* Right Side - Trading Panel */}
        <div className="w-96 bg-white border-l border-gray-200 flex flex-col">
          <div className="p-6 flex-1">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <Avatar className="w-10 h-10">
                  <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-500 text-white font-medium">
                    {coin.creatorAddress.slice(2, 4).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="text-sm text-gray-500">Creator</div>
                  <div
                    className="font-medium text-gray-900 cursor-pointer hover:text-blue-600"
                    onClick={() => handleCopyAddress(coin.creatorAddress)}
                  >
                    {coin.creatorAddress.slice(0, 6)}...{coin.creatorAddress.slice(-4)}
                  </div>
                </div>
              </div>
              <Button variant="ghost" size="sm">
                <Copy className="w-4 h-4" />
              </Button>
            </div>

            {/* Coin Title */}
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">{coin.name}</h1>
              <div className="flex items-center space-x-4">
                <Badge variant="secondary" className="text-sm">
                  {coin.symbol}
                </Badge>
                <div className="flex items-center space-x-1 text-green-600">
                  <TrendingUp className="w-4 h-4" />
                  <span className="text-sm font-medium">+{ (Math.random() * 20).toFixed(1)}%</span>
                </div>
              </div>
            </div>

            {/* Price Info */}
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-gray-500 mb-1">Market Cap</div>
                  <div className="font-semibold">
                    {coin.marketCap && parseFloat(coin.marketCap) > 0
                      ? `$${(parseFloat(coin.marketCap) / 1000).toFixed(1)}K`
                      : '$0'
                    }
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 mb-1">Price</div>
                  <div className="font-semibold">{currentPrice.toFixed(4)} ETH</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 mb-1">Volume</div>
                  <div className="font-semibold">{(Math.random() * 50).toFixed(1)} ETH</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 mb-1">Holders</div>
                  <div className="font-semibold">{coin.holders || 0}</div>
                </div>
              </div>
            </div>

            {/* Buy/Sell Tabs */}
            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'buy' | 'sell')} className="mb-6">
              <TabsList className="grid w-full grid-cols-2 mb-4">
                <TabsTrigger value="buy" className="text-sm">Buy</TabsTrigger>
                <TabsTrigger value="sell" className="text-sm">Sell</TabsTrigger>
              </TabsList>

              <TabsContent value="buy" className="space-y-4">
                <div>
                  <label className="text-sm text-gray-600 mb-2 block">Amount (ETH)</label>
                  <Input
                    type="number"
                    step="0.001"
                    placeholder="0.0"
                    value={tradeAmount}
                    onChange={(e) => setTradeAmount(e.target.value)}
                    className="text-lg"
                  />
                </div>

                {/* Quick Buy Buttons */}
                <div className="grid grid-cols-4 gap-2">
                  {quickBuyAmounts.map((amount) => (
                    <Button
                      key={amount}
                      variant="outline"
                      size="sm"
                      onClick={() => setTradeAmount(amount)}
                      className="text-xs"
                    >
                      {amount} ETH
                    </Button>
                  ))}
                </div>

                <div className="flex items-center justify-center py-2">
                  <ArrowUpDown className="w-4 h-4 text-gray-400" />
                </div>

                <div>
                  <label className="text-sm text-gray-600 mb-2 block">You'll receive (estimate)</label>
                  <div className="bg-gray-50 rounded-lg p-3 flex items-center justify-between">
                    <span className="text-lg font-medium">{quoteAmount}</span>
                    <span className="text-sm text-gray-500">{activeTab === "buy" ? coin.symbol : "ETH"}</span>
                  </div>
                  <div className="text-xs text-gray-400 mt-1">
                    * Estimates may vary from actual execution price
                  </div>
                </div>

                <Button
                  className="w-full bg-green-600 hover:bg-green-700 text-white"
                  onClick={handleTrade}
                  disabled={!tradeAmount || isTrading || !isConnected}
                  data-testid="button-buy"
                >
                  {isTrading ? (
                    <>
                      <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <DollarSign className="w-4 h-4 mr-2" />
                      {isConnected ? `Buy ${coin.symbol}` : "Connect Wallet"}
                    </>
                  )}
                </Button>
              </TabsContent>

              <TabsContent value="sell" className="space-y-4">
                <div>
                  <label className="text-sm text-gray-600 mb-2 block">Amount ({coin.symbol})</label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={tradeAmount}
                    onChange={(e) => setTradeAmount(e.target.value)}
                    className="text-lg"
                  />
                </div>

                <div className="flex items-center justify-center py-2">
                  <ArrowUpDown className="w-4 h-4 text-gray-400" />
                </div>

                <div>
                  <label className="text-sm text-gray-600 mb-2 block">You'll receive (estimate)</label>
                  <div className="bg-gray-50 rounded-lg p-3 flex items-center justify-between">
                    <span className="text-lg font-medium">{quoteAmount}
                    </span>
                    <span className="text-sm text-gray-500">ETH</span>
                  </div>
                  <div className="text-xs text-gray-400 mt-1">
                    * Estimates may vary from actual execution price
                  </div>
                </div>

                <Button
                  className="w-full bg-red-600 hover:bg-red-700 text-white"
                  onClick={handleTrade}
                  disabled={!tradeAmount || isTrading || !isConnected}
                  data-testid="button-sell"
                >
                  {isTrading ? (
                    <>
                      <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <TrendingDown className="w-4 h-4 mr-2" />
                      {isConnected ? `Sell ${coin.symbol}` : "Connect Wallet"}
                    </>
                  )}
                </Button>
              </TabsContent>
            </Tabs>

            {/* Balance Info */}
            <div className="text-center text-sm text-gray-500 mb-6">
              <div>
                Your balance: {ethBalance ? 
                  `${parseFloat(ethBalance.formatted).toFixed(4)} ETH` : 
                  (isConnected ? "Loading..." : "Connect wallet")
                }
              </div>
              <div>
                Your {coin.symbol}: {tokenBalance ? 
                  `${parseFloat(tokenBalance.formatted).toFixed(2)}` : 
                  (isConnected ? "0" : "Connect wallet")
                }
              </div>
            </div>

            {/* Tabs for Comments/Holders/Activity/Details */}
            <Tabs value={commentsTab} onValueChange={setCommentsTab}>
              <TabsList className="grid w-full grid-cols-4 mb-4">
                <TabsTrigger value="comments" className="text-xs">Comments</TabsTrigger>
                <TabsTrigger value="holders" className="text-xs">Holders</TabsTrigger>
                <TabsTrigger value="activity" className="text-xs">Activity</TabsTrigger>
                <TabsTrigger value="details" className="text-xs">Details</TabsTrigger>
              </TabsList>

              <TabsContent value="comments" className="mt-0">
                <div className="max-h-64 overflow-y-auto">
                  <Comments coinId={coin.id.toString()} />
                </div>
              </TabsContent>

              <TabsContent value="holders" className="mt-0">
                <div className="text-center py-8 text-gray-500">
                  <div className="text-sm">No holders data available</div>
                </div>
              </TabsContent>

              <TabsContent value="activity" className="mt-0">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm py-2 border-b">
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span>Buy</span>
                    </div>
                    <div>1.2K {coin.symbol}</div>
                    <div className="text-gray-500">2m ago</div>
                  </div>
                  <div className="flex items-center justify-between text-sm py-2 border-b">
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                      <span>Sell</span>
                    </div>
                    <div>800 {coin.symbol}</div>
                    <div className="text-gray-500">5m ago</div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="details" className="mt-0">
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Contract</span>
                    <span
                      className="font-mono text-xs cursor-pointer hover:text-blue-600"
                      onClick={() => handleCopyAddress(coin.contractAddress)}
                    >
                      {coin.contractAddress.slice(0, 6)}...{coin.contractAddress.slice(-4)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Symbol</span>
                    <span>{coin.symbol}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Total Supply</span>
                    <span>
                      {coin.initialSupply && !isNaN(parseFloat(coin.initialSupply))
                        ? parseFloat(coin.initialSupply).toLocaleString()
                        : '1,000,000'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Creator Fee</span>
                    <span>{coin.creatorFeeBps ? (coin.creatorFeeBps / 100).toFixed(1) : '0'}%</span>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </Layout>
  );
}