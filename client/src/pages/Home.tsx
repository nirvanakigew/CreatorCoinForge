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
import CoinCard, { CoinCardSkeleton } from "@/components/CoinCard";
import { type CreatorCoin } from "@shared/schema";
import { type WalletState } from "@/lib/web3";
import { MessageCircle, Share, Heart, Home as HomeIcon, MoreHorizontal } from "lucide-react";

interface Coin {
  id: string;
  name: string;
  symbol: string;
  contractAddress: string;
  creatorAddress: string;
  description: string;
  mediaURI?: string;
  initialSupply: string;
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

  // Calculate real stats from the fetched coins data
  const stats = [
    { label: "Total Coins", value: coins.length.toString() },
    { 
      label: "Active Creators", 
      value: new Set(coins.map(coin => coin.creatorAddress)).size.toString()
    },
    { 
      label: "Market Cap", 
      value: formatCurrency(coins.reduce((sum, coin) => sum + parseFloat(coin.marketCap || "0"), 0))
    },
    { 
      label: "24h Volume", 
      value: formatCurrency(coins.reduce((sum, coin) => sum + parseFloat(coin.volume24h || "0"), 0))
    },
  ];

  // Helper function to format currency values
  function formatCurrency(value: number): string {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(1)}K`;
    return `$${value.toFixed(0)}`;
  }


  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        

        {/* Stats Section */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6 mx-2 sm:mx-0">
          {stats.map((stat, index) => (
            <div key={index} className="text-center p-4 sm:p-6 bg-card rounded-lg sm:rounded-xl border border-border hover:shadow-lg transition-shadow">
              <div className="text-xl sm:text-2xl lg:text-3xl font-bold text-primary mb-1 sm:mb-2">{stat.value}</div>
              <div className="text-xs sm:text-sm text-muted-foreground font-medium">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Trending Coins */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-foreground">Trending Coins</h2>
            <Link href="/explore">
              <Button variant="outline">
                View All
              </Button>
            </Link>
          </div>

          {/* Coins Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mx-2 sm:mx-0">
            {loading ? (
              // Loading skeletons
              Array.from({ length: 6 }).map((_, i) => (
                <CoinCardSkeleton key={i} />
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
                <CoinCard
                  key={coin.id}
                  coin={coin as CreatorCoin}
                  onBuy={(coin) => {
                    window.location.href = `/trade/${coin.contractAddress}`;
                  }}
                  onView={(coin) => {
                    window.location.href = `/coin/${coin.contractAddress}`;
                  }}
                />
              ))
            )}
          </div>
        </div>

      </div>
    </Layout>
  );
}