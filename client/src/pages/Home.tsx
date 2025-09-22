import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, TrendingUp, Users, DollarSign, ExternalLink, RefreshCw, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Layout from "@/components/Layout";
import FollowButton from "@/components/FollowButton";
import { type CreatorCoin } from "@shared/schema";
import { type WalletState } from "@/lib/web3";
import { MessageCircle, Share, Heart, Home as HomeIcon, MoreHorizontal } from "lucide-react";

interface Coin {
  id: number;
  name: string;
  symbol: string;
  contractAddress: string;
  creatorAddress: string;
  description: string;
  imageUrl?: string;
  totalSupply: string;
  createdAt: string;
  creatorFeeBps?: number;
  protocolFeeBps?: number;
}

interface CoinsResponse {
  coins: Coin[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
  synced?: number;
}

export default function Home() {
  const [wallet, setWallet] = useState<WalletState>({
    isConnected: false,
    address: null,
    chainId: null,
    balance: null,
  });

  const [coins, setCoins] = useState<Coin[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    fetchCoins();
  }, []);

  const fetchCoins = async (showRefreshToast = false) => {
    try {
      setLoading(!showRefreshToast);
      setRefreshing(showRefreshToast);

      const response = await fetch("/api/coins?limit=50");
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: CoinsResponse = await response.json();
      setCoins(data.coins || []);

      if (showRefreshToast) {
        toast({
          title: "Coins refreshed",
          description: `Found ${data.coins.length} creator coins${data.synced ? ` (${data.synced} synced from blockchain)` : ''}`,
        });
      }

      console.log(`Loaded ${data.coins.length} coins`, data);
    } catch (error) {
      console.error("Error fetching coins:", error);
      toast({
        title: "Error loading coins",
        description: "Failed to fetch creator coins. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleCoinView = (coin: CreatorCoin) => {
    window.location.href = `/coin/${coin.contractAddress}`;
  };

  const filteredCoins = coins.filter(coin =>
    coin.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    coin.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
    coin.creatorAddress.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Layout>
      <div className="max-w-2xl mx-auto">
        {/* Feed Content */}
        <div className="space-y-6 p-6">
          {/* Search and Refresh */}
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search creator coins..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button 
              onClick={() => fetchCoins(true)}
              variant="outline"
              size="sm"
              disabled={loading || refreshing}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Syncing...' : 'Refresh'}
            </Button>
          </div>

          {/* Coins Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {loading ? (
              // Loading skeletons
              Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader>
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-muted rounded-full"></div>
                      <div className="space-y-2">
                        <div className="h-4 bg-muted rounded w-20"></div>
                        <div className="h-3 bg-muted rounded w-16"></div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="h-3 bg-muted rounded"></div>
                      <div className="h-3 bg-muted rounded w-3/4"></div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : filteredCoins.length === 0 ? (
              <div className="col-span-full text-center py-12">
                <div className="space-y-4">
                  <TrendingUp className="w-12 h-12 text-muted-foreground mx-auto" />
                  <div>
                    <h3 className="text-lg font-medium">No creator coins found</h3>
                    <p className="text-muted-foreground mt-1">
                      {searchTerm ? 
                        "Try adjusting your search terms or create the first creator coin!" :
                        "Be the first to create a creator coin on this platform!"
                      }
                    </p>
                  </div>
                  <Button asChild>
                    <a href="/create">Create Your First Coin</a>
                  </Button>
                </div>
              </div>
            ) : (
              filteredCoins.map((coin) => (
                <Card key={coin.id} className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => window.location.href = `/coin/${coin.contractAddress}`}>
                  <CardHeader>
                    <div className="flex items-center space-x-4">
                      {coin.imageUrl && coin.imageUrl !== 'ipfs://placeholder' ? (
                        <img 
                          src={coin.imageUrl} 
                          alt={coin.name}
                          className="w-12 h-12 rounded-full object-cover"
                          onError={(e) => {
                            // Fallback to gradient background
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            target.nextElementSibling?.classList.remove('hidden');
                          }}
                        />
                      ) : null}
                      <div className={`w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center ${coin.imageUrl && coin.imageUrl !== 'ipfs://placeholder' ? 'hidden' : ''}`}>
                        <span className="text-white font-bold text-lg">
                          {coin.symbol.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <CardTitle className="text-lg">{coin.name}</CardTitle>
                        <p className="text-sm text-muted-foreground">${coin.symbol}</p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {coin.description}
                      </p>

                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Supply:</span>
                        <span className="font-medium">
                          {parseFloat(coin.totalSupply).toLocaleString()} {coin.symbol}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Creator:</span>
                        <span className="font-mono text-xs">
                          {coin.creatorAddress.slice(0, 6)}...{coin.creatorAddress.slice(-4)}
                        </span>
                      </div>

                      {coin.creatorFeeBps !== undefined && (
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Creator Fee:</span>
                          <Badge variant="secondary">{(coin.creatorFeeBps / 100).toFixed(1)}%</Badge>
                        </div>
                      )}

                      <div className="flex gap-2 pt-2">
                        <Button size="sm" className="flex-1" onClick={(e) => {
                          e.stopPropagation();
                          window.location.href = `/trade/${coin.contractAddress}`;
                        }}>
                          <DollarSign className="w-4 h-4 mr-1" />
                          Trade
                        </Button>
                        <Button size="sm" variant="outline" onClick={(e) => {
                          e.stopPropagation();
                          window.open(`https://sepolia-explorer.base.org/address/${coin.contractAddress}`, '_blank');
                        }}>
                          <ExternalLink className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* Suggested Follows Sidebar */}
        <div className="fixed right-6 top-20 w-80 bg-white rounded-lg border border-gray-100 p-6 hidden xl:block">
          <h3 className="font-medium text-gray-900 mb-4">Suggested follows</h3>
          <div className="space-y-3">
            {coins.slice(0, 3).map((coin, i) => (
              <div key={coin.id} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-medium">
                      {coin.name.charAt(0)}
                    </span>
                  </div>
                  <span className="font-medium text-gray-900">{coin.name}</span>
                </div>
                <FollowButton userId={coin.creatorAddress} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}

