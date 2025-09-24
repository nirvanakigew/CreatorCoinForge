
import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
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
import Comments from "@/components/Comments";
import {
  Heart,
  MessageCircle,
  Share,
  Copy,
  TrendingUp,
  ArrowUpDown,
  DollarSign,
  ExternalLink,
  ChevronDown,
  MoreHorizontal
} from "lucide-react";

export default function CoinDetails() {
  const { address: contractAddress } = useParams();
  const [coin, setCoin] = useState<CreatorCoin | null>(null);
  const [loading, setLoading] = useState(true);
  const [buyAmount, setBuyAmount] = useState("0.0");
  const [activeTab, setActiveTab] = useState("comments");
  const [isLiked, setIsLiked] = useState(false);
  const { toast } = useToast();

  // Fetch coin data
  const { data: coinData, error: coinError } = useQuery<CreatorCoin>({
    queryKey: [`/api/coins/${contractAddress}`],
    enabled: !!contractAddress,
    retry: 2,
    retryDelay: 1000,
  });

  useEffect(() => {
    if (coinData) {
      setCoin(coinData);
      setLoading(false);
    } else if (coinError) {
      // Fallback data
      const fallbackCoin: CreatorCoin = {
        id: contractAddress as string,
        contractAddress: contractAddress as string,
        name: "Playa Mangle",
        symbol: "PLAYA",
        creatorAddress: "0x2f250c0440a48493719120beb1a4f95ee3e72033",
        description: "A beautiful beach paradise token",
        mediaURI: "ipfs://placeholder",
        initialSupply: "1000000",
        currentPrice: "0.001",
        marketCap: "1000",
        holders: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        creatorFeeBps: 200,
        volume24h: "100"
      };
      setCoin(fallbackCoin);
      setLoading(false);
    }
  }, [coinData, coinError, contractAddress]);

  const handleCopyAddress = () => {
    if (coin) {
      navigator.clipboard.writeText(coin.contractAddress);
      toast({
        title: "Copied to clipboard",
        description: "Contract address copied successfully",
      });
    }
  };

  const handleLike = () => {
    setIsLiked(!isLiked);
    toast({
      title: isLiked ? "Unliked" : "Liked",
      description: `You ${isLiked ? "unliked" : "liked"} ${coin?.name}`,
    });
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({
      title: "Link copied",
      description: "Share link copied to clipboard",
    });
  };

  const handleBuy = () => {
    toast({
      title: "Buy order placed",
      description: `Buying ${buyAmount} ETH worth of ${coin?.symbol}`,
    });
  };

  if (loading || !coin) {
    return (
      <Layout>
        <div className="min-h-screen bg-gray-50">
          <div className="max-w-6xl mx-auto p-4">
            <div className="animate-pulse grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <div className="aspect-square bg-gray-200 rounded-2xl"></div>
              </div>
              <div className="space-y-4">
                <div className="h-8 bg-gray-200 rounded"></div>
                <div className="h-20 bg-gray-200 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-6xl mx-auto p-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Side - Main Image */}
            <div className="lg:col-span-2">
              <div className="relative">
                {coin.mediaURI && coin.mediaURI !== 'ipfs://placeholder' ? (
                  <img 
                    src={ipfsService.getGatewayUrl(coin.mediaURI)}
                    alt={coin.name}
                    className="w-full aspect-square object-cover rounded-2xl shadow-lg"
                  />
                ) : (
                  <div className="w-full aspect-square bg-gradient-to-br from-blue-400 via-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <div className="text-center text-white">
                      <div className="text-6xl font-bold mb-4">{coin.symbol.charAt(0)}</div>
                      <div className="text-xl">{coin.symbol}</div>
                    </div>
                  </div>
                )}
                
                {/* Action buttons overlay */}
                <div className="absolute bottom-4 left-4 flex space-x-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="bg-white/90 backdrop-blur-sm hover:bg-white"
                    onClick={handleLike}
                  >
                    <Heart className={`w-4 h-4 ${isLiked ? 'fill-red-500 text-red-500' : ''}`} />
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="bg-white/90 backdrop-blur-sm hover:bg-white"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="bg-white/90 backdrop-blur-sm hover:bg-white"
                    onClick={handleShare}
                  >
                    <Share className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="bg-white/90 backdrop-blur-sm hover:bg-white"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Right Side - Details Panel */}
            <div className="space-y-6">
              {/* Creator Info */}
              <div className="bg-white rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <Avatar className="w-10 h-10">
                      <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-500 text-white font-medium">
                        {coin.creatorAddress.slice(2, 4).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="text-sm text-gray-500">gelo000</div>
                      <div className="text-sm text-gray-400">Token</div>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm">
                    <MoreHorizontal className="w-4 h-4" />
                  </Button>
                </div>

                {/* Coin Title */}
                <div className="mb-6">
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">{coin.name}</h1>
                  <div className="text-lg text-gray-600">1 token, 2025</div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div>
                    <div className="text-sm text-gray-500">Market Cap</div>
                    <div className="font-semibold text-green-600">
                      ▲ ${parseFloat(coin.marketCap || "0").toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">24h Volume</div>
                    <div className="font-semibold">
                      ${parseFloat(coin.volume24h || "0").toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">Creator Earnings</div>
                    <div className="font-semibold">$0.00</div>
                  </div>
                </div>

                {/* Buy Section */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-semibold">Buy</span>
                    <Button variant="ghost" size="sm">
                      <ChevronDown className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="relative">
                    <Input
                      type="number"
                      value={buyAmount}
                      onChange={(e) => setBuyAmount(e.target.value)}
                      className="text-right pr-16 text-2xl h-16 bg-gray-50 border-gray-200"
                      placeholder="0.0"
                    />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center space-x-2">
                      <div className="w-6 h-6 rounded-full bg-black flex items-center justify-center">
                        <div className="w-3 h-3 rounded-full bg-white"></div>
                      </div>
                      <span className="font-medium">ETH</span>
                    </div>
                  </div>

                  <div className="text-sm text-gray-500 text-center">
                    Balance: 0 ETH
                  </div>

                  <div className="text-center text-sm text-red-500">
                    Insufficient balance
                  </div>

                  <Button
                    className="w-full bg-green-600 hover:bg-green-700 text-white h-12 text-lg font-semibold rounded-xl"
                    onClick={handleBuy}
                    disabled={parseFloat(buyAmount) <= 0}
                  >
                    Buy
                  </Button>

                  <Button
                    variant="outline"
                    className="w-full h-12 text-lg font-semibold rounded-xl border-gray-300"
                  >
                    Sell
                  </Button>
                </div>
              </div>

              {/* Tabs Section */}
              <div className="bg-white rounded-2xl">
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList className="grid w-full grid-cols-4 bg-gray-50 rounded-t-2xl">
                    <TabsTrigger value="comments" className="text-sm">Comments</TabsTrigger>
                    <TabsTrigger value="holders" className="text-sm">Holders 6</TabsTrigger>
                    <TabsTrigger value="activity" className="text-sm">Activity</TabsTrigger>
                    <TabsTrigger value="details" className="text-sm">Details</TabsTrigger>
                  </TabsList>

                  <div className="p-6">
                    <TabsContent value="comments" className="mt-0">
                      <div className="space-y-4">
                        <Input 
                          placeholder="Add a comment..."
                          className="bg-gray-50 border-gray-200"
                        />
                        <div className="text-center text-sm text-gray-500 py-8">
                          Become a holder to unlock 🔒
                        </div>
                        <div className="flex items-center space-x-3 p-3 bg-orange-50 rounded-lg">
                          <Avatar className="w-8 h-8">
                            <AvatarFallback className="bg-orange-200 text-orange-800 text-xs">
                              BH
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="text-sm font-medium">bitcoin_base_eth</div>
                            <div className="text-xs text-gray-500">Good vibes</div>
                            <div className="text-xs text-orange-600">Reply</div>
                          </div>
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="holders" className="mt-0">
                      <div className="text-center py-8 text-gray-500">
                        <div className="text-sm">No holders data available</div>
                      </div>
                    </TabsContent>

                    <TabsContent value="activity" className="mt-0">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-sm py-3 border-b border-gray-100">
                          <div className="flex items-center space-x-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            <span>Buy</span>
                          </div>
                          <div>1.2K {coin.symbol}</div>
                          <div className="text-gray-500">2m ago</div>
                        </div>
                        <div className="flex items-center justify-between text-sm py-3 border-b border-gray-100">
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
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <span className="text-gray-500">Contract Address</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleCopyAddress}
                            className="font-mono text-xs"
                          >
                            {coin.contractAddress.slice(0, 6)}...{coin.contractAddress.slice(-4)}
                            <Copy className="w-3 h-3 ml-1" />
                          </Button>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Symbol</span>
                          <span>{coin.symbol}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Total Supply</span>
                          <span>{parseFloat(coin.initialSupply).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Creator Fee</span>
                          <span>{(coin.creatorFeeBps / 100).toFixed(1)}%</span>
                        </div>
                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={() => window.open(`https://sepolia-explorer.base.org/address/${coin.contractAddress}`, '_blank')}
                        >
                          <ExternalLink className="w-4 h-4 mr-2" />
                          View on Explorer
                        </Button>
                      </div>
                    </TabsContent>
                  </div>
                </Tabs>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
