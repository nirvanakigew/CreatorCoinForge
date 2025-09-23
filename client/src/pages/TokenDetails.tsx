
import { useState, useEffect } from "react";
import { useParams, Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Layout from "@/components/Layout";
import { Heart, MessageCircle, Share, TrendingUp, TrendingDown, Users, ExternalLink, Copy, MoreHorizontal } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ipfsService } from "@/lib/ipfs";

interface TokenDetails {
  id: string;
  name: string;
  symbol: string;
  contractAddress: string;
  creatorAddress: string;
  description: string;
  mediaURI?: string;
  currentPrice: string;
  marketCap: string;
  holders: number;
  volume24h: string;
  priceChange24h: number;
  supply: string;
  createdAt: string;
}

interface TokenHolder {
  address: string;
  balance: string;
  percentage: number;
}

interface TokenActivity {
  id: string;
  type: 'buy' | 'sell';
  amount: string;
  price: string;
  user: string;
  timestamp: string;
}

export default function TokenDetails() {
  const { contractAddress } = useParams();
  const [token, setToken] = useState<TokenDetails | null>(null);
  const [holders, setHolders] = useState<TokenHolder[]>([]);
  const [activity, setActivity] = useState<TokenActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("activity");
  const { toast } = useToast();

  useEffect(() => {
    fetchTokenDetails();
  }, [contractAddress]);

  const fetchTokenDetails = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/coins/${contractAddress}`);
      if (!response.ok) throw new Error('Token not found');
      
      const data = await response.json();
      setToken(data);
      
      // Mock data for demonstration
      setHolders([
        { address: data.creatorAddress, balance: "500000", percentage: 50 },
        { address: "0x1234...5678", balance: "200000", percentage: 20 },
        { address: "0x9876...4321", balance: "150000", percentage: 15 },
      ]);
      
      setActivity([
        { id: "1", type: "buy", amount: "1000", price: "0.01", user: "0x1234...5678", timestamp: "2m" },
        { id: "2", type: "sell", amount: "500", price: "0.009", user: "0x9876...4321", timestamp: "5m" },
        { id: "3", type: "buy", amount: "2000", price: "0.008", user: "0xabcd...efgh", timestamp: "12m" },
      ]);
    } catch (error) {
      console.error('Error fetching token details:', error);
      toast({
        title: "Error",
        description: "Failed to load token details",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const copyAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    toast({
      title: "Copied!",
      description: "Address copied to clipboard",
    });
  };

  const formatPrice = (price: string) => {
    return parseFloat(price).toFixed(4);
  };

  const formatNumber = (num: string | number) => {
    const value = typeof num === 'string' ? parseFloat(num) : num;
    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
    return value.toString();
  };

  if (loading) {
    return (
      <Layout>
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-64 bg-muted rounded-xl"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="h-32 bg-muted rounded-lg"></div>
                <div className="h-48 bg-muted rounded-lg"></div>
              </div>
              <div className="space-y-4">
                <div className="h-40 bg-muted rounded-lg"></div>
                <div className="h-32 bg-muted rounded-lg"></div>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!token) {
    return (
      <Layout>
        <div className="max-w-6xl mx-auto px-4 py-8 text-center">
          <h1 className="text-2xl font-bold mb-4">Token not found</h1>
          <Link href="/">
            <Button>Back to Home</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        {/* Hero Section */}
        <div className="relative">
          <div className="aspect-[16/9] lg:aspect-[21/9] rounded-2xl overflow-hidden bg-gradient-to-br from-purple-500 via-blue-500 to-green-500 relative">
            {token.mediaURI && token.mediaURI !== 'ipfs://placeholder' ? (
              <img
                src={ipfsService.getGatewayUrl(token.mediaURI)}
                alt={token.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <div className="text-center text-white">
                  <div className="text-6xl font-bold mb-4">{token.symbol}</div>
                  <div className="text-xl opacity-80">{token.name}</div>
                </div>
              </div>
            )}
            
            {/* Overlay Controls */}
            <div className="absolute top-4 right-4 flex gap-2">
              <Button size="sm" variant="secondary" className="bg-black/20 backdrop-blur-sm text-white border-white/20">
                <Heart className="w-4 h-4" />
              </Button>
              <Button size="sm" variant="secondary" className="bg-black/20 backdrop-blur-sm text-white border-white/20">
                <Share className="w-4 h-4" />
              </Button>
              <Button size="sm" variant="secondary" className="bg-black/20 backdrop-blur-sm text-white border-white/20">
                <MoreHorizontal className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Token Header */}
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <h1 className="text-3xl font-bold">{token.name}</h1>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <span>by</span>
                  <button 
                    onClick={() => copyAddress(token.creatorAddress)}
                    className="hover:text-foreground transition-colors flex items-center gap-1"
                  >
                    {token.creatorAddress.slice(0, 6)}...{token.creatorAddress.slice(-4)}
                    <Copy className="w-3 h-3" />
                  </button>
                  <Badge variant="secondary">{token.symbol}</Badge>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm text-muted-foreground">Current Price</div>
                <div className="text-2xl font-bold">${formatPrice(token.currentPrice)}</div>
                <div className={`flex items-center gap-1 text-sm ${token.priceChange24h >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {token.priceChange24h >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  {Math.abs(token.priceChange24h).toFixed(2)}%
                </div>
              </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4 text-center">
                  <div className="text-lg font-bold text-green-600">${formatNumber(token.marketCap)}</div>
                  <div className="text-sm text-muted-foreground">Market Cap</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <div className="text-lg font-bold">${formatNumber(token.volume24h || "12500")}</div>
                  <div className="text-sm text-muted-foreground">24h Volume</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <div className="text-lg font-bold flex items-center justify-center gap-1">
                    <Users className="w-4 h-4" />
                    {token.holders}
                  </div>
                  <div className="text-sm text-muted-foreground">Holders</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <div className="text-lg font-bold">{formatNumber(token.supply)}</div>
                  <div className="text-sm text-muted-foreground">Total Supply</div>
                </CardContent>
              </Card>
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="activity">Activity</TabsTrigger>
                <TabsTrigger value="holders">Holders</TabsTrigger>
                <TabsTrigger value="about">About</TabsTrigger>
              </TabsList>

              <TabsContent value="activity" className="space-y-4">
                <div className="space-y-2">
                  {activity.map((item) => (
                    <Card key={item.id}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Badge variant={item.type === 'buy' ? 'default' : 'destructive'}>
                              {item.type.toUpperCase()}
                            </Badge>
                            <span className="font-medium">{formatNumber(item.amount)} {token.symbol}</span>
                            <span className="text-muted-foreground">@</span>
                            <span className="font-medium">${item.price}</span>
                          </div>
                          <div className="text-right text-sm text-muted-foreground">
                            <div>{item.user}</div>
                            <div>{item.timestamp}</div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="holders" className="space-y-4">
                <div className="space-y-2">
                  {holders.map((holder, index) => (
                    <Card key={holder.address}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="text-sm text-muted-foreground">#{index + 1}</span>
                            <Avatar className="w-8 h-8">
                              <AvatarFallback className="text-xs">
                                {holder.address.slice(2, 4).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <button 
                              onClick={() => copyAddress(holder.address)}
                              className="font-mono text-sm hover:text-primary transition-colors"
                            >
                              {holder.address.slice(0, 6)}...{holder.address.slice(-4)}
                            </button>
                          </div>
                          <div className="text-right">
                            <div className="font-medium">{formatNumber(holder.balance)} {token.symbol}</div>
                            <div className="text-sm text-muted-foreground">{holder.percentage}%</div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="about" className="space-y-4">
                <Card>
                  <CardContent className="p-6">
                    <h3 className="font-semibold mb-3">Description</h3>
                    <p className="text-muted-foreground leading-relaxed">
                      {token.description || "No description provided for this token."}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <h3 className="font-semibold mb-3">Token Details</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Contract Address:</span>
                        <button 
                          onClick={() => copyAddress(token.contractAddress)}
                          className="font-mono hover:text-primary transition-colors flex items-center gap-1"
                        >
                          {token.contractAddress.slice(0, 8)}...{token.contractAddress.slice(-6)}
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Created:</span>
                        <span>{new Date(token.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Trade Card */}
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold mb-4">Trade {token.symbol}</h3>
                <div className="space-y-4">
                  <Link href={`/trade/${token.contractAddress}`}>
                    <Button className="w-full" size="lg">
                      Buy/Sell
                    </Button>
                  </Link>
                  <Button variant="outline" className="w-full" size="lg">
                    <ExternalLink className="w-4 h-4 mr-2" />
                    View on Explorer
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Creator Card */}
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold mb-4">Creator</h3>
                <div className="flex items-center gap-3 mb-4">
                  <Avatar>
                    <AvatarFallback>
                      {token.creatorAddress.slice(2, 4).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="font-medium">Creator</div>
                    <div className="text-sm text-muted-foreground font-mono">
                      {token.creatorAddress.slice(0, 6)}...{token.creatorAddress.slice(-4)}
                    </div>
                  </div>
                </div>
                <Button variant="outline" className="w-full">
                  Follow
                </Button>
              </CardContent>
            </Card>

            {/* Community */}
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold mb-4">Community</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Total Members</span>
                    <span className="font-medium">{token.holders}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Active Today</span>
                    <span className="font-medium">{Math.floor(token.holders * 0.3)}</span>
                  </div>
                  <Button variant="outline" className="w-full">
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Join Discussion
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
