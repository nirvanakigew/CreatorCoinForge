import { useState, useEffect, useCallback, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { type CreatorCoin, type Transaction } from "@shared/schema";
import { contractService, type CoinInfo } from "@/lib/contracts";
import { ipfsService } from "@/lib/ipfs";
import { useZoraTradingService } from "@/lib/zora-trading";
import { useAccount, usePublicClient, useWalletClient } from "wagmi";
import { ArrowUpDown, TrendingUp, Clock, Gift, BarChart3 } from "lucide-react";

const tradeSchema = z.object({
  amount: z.string().min(1, "Amount is required"),
  slippage: z.number().min(0).max(50).default(2),
});

type TradeFormData = z.infer<typeof tradeSchema>;

interface TradingInterfaceProps {
  coin: CreatorCoin;
  userAddress?: string;
}

interface TradeHistory {
  type: 'buy' | 'sell';
  amount: string;
  price: string;
  timestamp: string;
}

export default function TradingInterface({ coin, userAddress }: TradingInterfaceProps) {
  const [activeTab, setActiveTab] = useState<'buy' | 'sell'>('buy');
  const [coinInfo, setCoinInfo] = useState<CoinInfo | null>(null);
  const [quote, setQuote] = useState<any>(null);
  const { toast } = useToast();
  
  // Wagmi hooks for Zora trading
  const { address } = useAccount();
  const publicClient = usePublicClient();
  const { data: walletClient } = useWalletClient();
  
  // Initialize Zora trading service
  const zoraTradingService = useZoraTradingService(
    walletClient,
    publicClient,
    walletClient
  );

  const form = useForm<TradeFormData>({
    resolver: zodResolver(tradeSchema),
    defaultValues: {
      amount: "",
      slippage: 2,
    },
  });

  // Fetch recent transactions
  const { data: transactions = [] } = useQuery<Transaction[]>({
    queryKey: ['/api/transactions/coin', coin.id],
    enabled: !!coin.id,
  });

  // Fetch coin contract info 
  useEffect(() => {
    if (coin.contractAddress) {
      contractService.getCoinInfo(coin.contractAddress)
        .then(setCoinInfo)
        .catch(console.error);
    }
  }, [coin.contractAddress]);
  
  // Local debounce implementation
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  const debouncedGetQuote = useCallback(
    (amount: string, type: 'buy' | 'sell', contractAddress: string) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      
      debounceTimerRef.current = setTimeout(async () => {
        if (!zoraTradingService) return;
        
        try {
          if (type === 'buy') {
            const quote = await zoraTradingService.getETHToTokenQuote(contractAddress as `0x${string}`, amount);
            setQuote(quote);
          } else {
            const quote = await zoraTradingService.getTokenToETHQuote(contractAddress as `0x${string}`, amount);
            setQuote(quote);
          }
        } catch (error) {
          console.error('Error getting quote:', error);
          setQuote(null);
        }
      }, 500);
    },
    [zoraTradingService]
  );
  
  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);
  
  // Get trading quotes when amount changes
  useEffect(() => {
    const amount = form.watch("amount");
    if (amount && zoraTradingService && coin.contractAddress) {
      debouncedGetQuote(amount, activeTab, coin.contractAddress);
    } else {
      setQuote(null);
    }
  }, [form.watch("amount"), activeTab, zoraTradingService, coin.contractAddress, debouncedGetQuote]);

  const tradeMutation = useMutation({
    mutationFn: async (data: TradeFormData & { type: 'buy' | 'sell' }) => {
      if (!zoraTradingService) {
        throw new Error("Wallet not connected");
      }
      
      if (!coin.contractAddress) {
        throw new Error("No contract address");
      }
      
      if (data.type === 'buy') {
        return await zoraTradingService.buyCreatorCoinWithETH(
          coin.contractAddress as `0x${string}`,
          data.amount,
          data.slippage / 100
        );
      } else {
        return await zoraTradingService.sellCreatorCoinForETH(
          coin.contractAddress as `0x${string}`,
          data.amount,
          data.slippage / 100
        );
      }
    },
    onSuccess: (result, variables) => {
      if (result.success) {
        toast({
          title: "Trade Successful",
          description: `Successfully ${variables.type === 'buy' ? 'bought' : 'sold'} ${variables.amount} ${coin.symbol}. Tx: ${result.hash.slice(0, 6)}...${result.hash.slice(-4)}`,
        });
        form.reset();
        setQuote(null);
      } else {
        toast({
          title: "Trade Failed",
          description: result.error || "Failed to execute trade",
          variant: "destructive",
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Trade Failed",
        description: error.message || "Failed to execute trade",
        variant: "destructive",
      });
    },
  });

  const claimRewardsMutation = useMutation({
    mutationFn: async () => {
      if (!coin.contractAddress) throw new Error("No contract address");
      return await contractService.claimRewards(coin.contractAddress);
    },
    onSuccess: (txHash) => {
      toast({
        title: "Rewards Claimed",
        description: `Transaction: ${txHash.slice(0, 6)}...${txHash.slice(-4)}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Claim Failed",
        description: error.message || "Failed to claim rewards",
        variant: "destructive",
      });
    },
  });

  const handleTrade = (data: TradeFormData) => {
    tradeMutation.mutate({ ...data, type: activeTab });
  };

  const testZoraSDK = async () => {
    if (!zoraTradingService || !coin.contractAddress) {
      toast({
        title: "Test Failed",
        description: "Wallet not connected or no contract address",
        variant: "destructive",
      });
      return;
    }

    try {
      const chainId = await zoraTradingService.getCurrentChainId();
      const isSupported = await zoraTradingService.isTokenSupported(coin.contractAddress as `0x${string}`);
      
      toast({
        title: "Zora SDK Test",
        description: `Chain: ${chainId}, Token supported: ${isSupported}`,
      });
      
      console.log("Zora SDK Test Results:", {
        chainId,
        isSupported,
        contractAddress: coin.contractAddress
      });
    } catch (error) {
      console.error("Zora SDK test failed:", error);
      toast({
        title: "Test Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const simulatedTrades: TradeHistory[] = [
    { type: 'buy', amount: '1,250', price: '0.0085', timestamp: new Date(Date.now() - 2 * 60000).toISOString() },
    { type: 'sell', amount: '800', price: '0.0083', timestamp: new Date(Date.now() - 5 * 60000).toISOString() },
    { type: 'buy', amount: '2,100', price: '0.0084', timestamp: new Date(Date.now() - 8 * 60000).toISOString() },
  ];

  const quickBuyAmounts = ['0.01', '0.05', '0.1', '0.5'];
  const currentPrice = parseFloat(coin.currentPrice || "0.0084");
  const watchValue = form.watch("amount");
  const estimatedReceive = quote && activeTab === 'buy' 
    ? (Number(quote.amountOut) / 10**18).toFixed(0)
    : quote && activeTab === 'sell'
    ? (Number(quote.amountOut) / 10**18).toFixed(6)
    : watchValue ? (parseFloat(watchValue) / currentPrice).toFixed(0) : "0";
  
  const platformFee = quote 
    ? (Number(quote.fees.platform) / 10**18).toFixed(6)
    : watchValue ? (parseFloat(watchValue) * 0.01).toFixed(6) : "0";
    
  const creatorFee = quote 
    ? (Number(quote.fees.creator) / 10**18).toFixed(6)
    : watchValue ? (parseFloat(watchValue) * (coin.creatorFeeBps / 10000)).toFixed(6) : "0";
    
  const priceImpact = quote ? quote.priceImpact.toFixed(2) : "0.5";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Coin Details */}
      <div className="lg:col-span-2 space-y-6">
        {/* Header */}
        <Card className="coin-card">
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="relative">
                {coin.mediaURI ? (
                  <img 
                    src={ipfsService.getGatewayUrl(coin.mediaURI)}
                    alt={coin.name}
                    className="w-16 h-16 rounded-xl object-cover"
                  />
                ) : (
                  <div className="w-16 h-16 bg-primary/20 rounded-xl flex items-center justify-center">
                    <span className="text-2xl font-bold text-primary">{coin.symbol.charAt(0)}</span>
                  </div>
                )}
              </div>
              <div className="flex-1">
                <h3 className="text-2xl font-bold" data-testid="text-coin-name">{coin.name}</h3>
                <p className="text-muted-foreground" data-testid="text-creator-address">
                  @{coin.creatorAddress.slice(2, 8)}
                </p>
                <div className="flex items-center space-x-4 mt-2">
                  <Badge variant="secondary">
                    {coin.symbol}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    {coin.holders || 0} Holders
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-primary" data-testid="text-market-cap">
                  {coin.marketCap && parseFloat(coin.marketCap) > 0 
                    ? `$${(parseFloat(coin.marketCap) / 1000).toFixed(1)}K` 
                    : '$0'
                  }
                </div>
                <div className="text-sm text-muted-foreground">Market Cap</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Price Chart Placeholder */}
        <Card className="coin-card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center">
                <BarChart3 className="w-5 h-5 mr-2" />
                Price Chart
              </span>
              <div className="flex space-x-2">
                <Button variant="outline" size="sm" className="bg-primary text-primary-foreground">
                  24H
                </Button>
                <Button variant="ghost" size="sm">7D</Button>
                <Button variant="ghost" size="sm">30D</Button>
                <Button variant="ghost" size="sm">ALL</Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 bg-muted rounded-lg flex items-center justify-center">
              <div className="text-center">
                <BarChart3 className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                <p className="text-muted-foreground">Price chart will be displayed here</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Integrate with TradingView or custom charting library
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Trades */}
        <Card className="coin-card">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Clock className="w-5 h-5 mr-2" />
              Recent Trades
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {simulatedTrades.map((trade, index) => (
                <div key={index} className="flex items-center justify-between py-2 border-b border-border last:border-b-0">
                  <div className="flex items-center space-x-3">
                    <div className={`w-2 h-2 rounded-full ${
                      trade.type === 'buy' ? 'bg-accent' : 'bg-destructive'
                    }`} />
                    <span className="text-sm capitalize">{trade.type}</span>
                  </div>
                  <div className="text-sm">{trade.amount} {coin.symbol}</div>
                  <div className="text-sm">{trade.price} ETH</div>
                  <div className="text-sm text-muted-foreground">
                    {formatTime(trade.timestamp)}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Trading Panel */}
      <div className="space-y-6">
        {/* Buy/Sell Interface */}
        <Card className="trading-panel">
          <CardHeader>
            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'buy' | 'sell')}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="buy" data-testid="tab-buy">Buy</TabsTrigger>
                <TabsTrigger value="sell" data-testid="tab-sell">Sell</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={form.handleSubmit(handleTrade)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="pay">You Pay</Label>
                <div className="flex space-x-2">
                  <Input
                    id="pay"
                    type="number"
                    step="0.001"
                    placeholder="0.0"
                    {...form.register("amount")}
                    className="flex-1"
                    data-testid="input-trade-amount"
                  />
                  <Button type="button" variant="outline" className="px-4 font-medium">
                    ETH
                  </Button>
                </div>
              </div>

              <div className="flex justify-center">
                <Button type="button" variant="ghost" size="sm" className="p-2">
                  <ArrowUpDown className="w-4 h-4 text-muted-foreground" />
                </Button>
              </div>

              <div className="space-y-2">
                <Label htmlFor="receive">You Receive</Label>
                <div className="flex space-x-2">
                  <Input
                    id="receive"
                    value={estimatedReceive}
                    readOnly
                    className="flex-1 bg-muted"
                    data-testid="input-receive-amount"
                  />
                  <Button type="button" variant="outline" className="px-4 font-medium">
                    {coin.symbol}
                  </Button>
                </div>
              </div>

              {/* Trade Details */}
              <Card className="bg-muted p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Price per token</span>
                  <span data-testid="text-token-price">{currentPrice.toFixed(4)} ETH</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Platform fee</span>
                  <span data-testid="text-platform-fee">{platformFee} ETH</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Creator fee ({(coin.creatorFeeBps / 100).toFixed(1)}%)</span>
                  <span data-testid="text-creator-fee">{creatorFee} ETH</span>
                </div>
                {quote && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Price impact</span>
                      <span data-testid="text-price-impact" className={priceImpact > 5 ? "text-destructive" : ""}>{priceImpact}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Slippage tolerance</span>
                      <span data-testid="text-slippage">{form.watch("slippage")}%</span>
                    </div>
                  </>
                )}
                {zoraTradingService && (
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Powered by</span>
                    <span className="font-medium">Zora SDK</span>
                  </div>
                )}
              </Card>

              <div className="space-y-2">
                <Button 
                  type="submit" 
                  className={`w-full ${
                    activeTab === 'buy' 
                      ? 'bg-accent text-accent-foreground hover:bg-accent/90' 
                      : 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
                  }`}
                  disabled={tradeMutation.isPending}
                  data-testid="button-execute-trade"
                >
                  {tradeMutation.isPending ? (
                    <>
                      <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      {activeTab === 'buy' ? 'Buying...' : 'Selling...'}
                    </>
                  ) : (
                    `${activeTab === 'buy' ? 'Buy' : 'Sell'} ${coin.symbol} Tokens`
                  )}
                </Button>
                
                {zoraTradingService && (
                  <Button 
                    type="button" 
                    variant="outline" 
                    className="w-full"
                    onClick={testZoraSDK}
                  >
                    Test Zora SDK
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card className="coin-card">
          <CardHeader>
            <CardTitle className="text-base">Quick Buy</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2">
            {quickBuyAmounts.map((amount) => (
              <Button
                key={amount}
                variant="outline"
                size="sm"
                onClick={() => form.setValue("amount", amount)}
                data-testid={`button-quick-buy-${amount}`}
              >
                {amount} ETH
              </Button>
            ))}
          </CardContent>
        </Card>

        {/* Rewards Panel */}
        {userAddress && (
          <Card className="coin-card">
            <CardHeader>
              <CardTitle className="text-base flex items-center">
                <Gift className="w-4 h-4 mr-2" />
                Your Rewards
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Unclaimed Rewards</span>
                <span className="font-medium" data-testid="text-unclaimed-rewards">
                  {coinInfo?.unclaimedRewards || "0.0000"} ETH
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Holdings</span>
                <span className="font-medium" data-testid="text-user-balance">
                  {coinInfo?.balance || "0"} {coin.symbol}
                </span>
              </div>
              <Button 
                className="w-full bg-primary text-primary-foreground hover:bg-primary"
                onClick={() => claimRewardsMutation.mutate()}
                disabled={claimRewardsMutation.isPending || !coinInfo?.unclaimedRewards || parseFloat(coinInfo.unclaimedRewards) === 0}
                data-testid="button-claim-rewards"
              >
                {claimRewardsMutation.isPending ? (
                  <>
                    <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    Claiming...
                  </>
                ) : (
                  <>
                    <Gift className="w-4 h-4 mr-2" />
                    Claim Rewards
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
