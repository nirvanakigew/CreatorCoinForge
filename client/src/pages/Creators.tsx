import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Search, TrendingUp, Users, DollarSign, Star, Filter } from "lucide-react";
import Layout from "@/components/Layout";
import { type CreatorCoin } from "@shared/schema";
import Link from "next/link"; // Assuming Link is from next/link for routing

interface Creator {
  id: string;
  address: string;
  username: string;
  profileImageUrl?: string;
  bio?: string;
  totalValue: string;
  coinsCreated: number;
  followers: number;
  verified?: boolean;
  change24h: number;
  lastActive: string;
  // Added fields from the old_str replacement for context, though not used in the original provided code
  name?: string;
  symbol?: string;
  description?: string;
  currentPrice?: number;
  marketCap?: number;
  holders?: number;
  contractAddress?: string;
}

export default function Creators() {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<'value' | 'coins' | 'followers'>('value');

  // Fetch all coins to aggregate creator data
  const { data: coins = [], isLoading, error } = useQuery<CreatorCoin[]>({
    queryKey: ['/api/coins'],
    queryFn: async () => {
      const response = await fetch('/api/coins?limit=50');
      if (!response.ok) {
        throw new Error(`Failed to fetch coins: ${response.status}`);
      }
      const data = await response.json();
      return data.coins || [];
    },
  });

  // Process coins data to get unique creators with aggregated stats
  const creators: Creator[] = coins.reduce((acc, coin) => {
    const existingCreator = acc.find(c => c.address === coin.creatorAddress);

    const coinValue = parseFloat(coin.marketCap || "0");
    const change = (Math.random() - 0.5) * 20; // Mock 24h change

    if (existingCreator) {
      existingCreator.totalValue = (parseFloat(existingCreator.totalValue) + coinValue).toFixed(2);
      existingCreator.coinsCreated += 1;
      existingCreator.change24h = (existingCreator.change24h + change) / 2; // Average change
    } else {
      acc.push({
        id: coin.creatorAddress,
        address: coin.creatorAddress,
        username: `@${coin.creatorAddress.slice(2, 8)}`,
        totalValue: coinValue.toFixed(2),
        coinsCreated: 1,
        followers: Math.floor(Math.random() * 1000) + 50,
        verified: Math.random() > 0.7,
        change24h: change,
        lastActive: new Date(Date.now() - Math.random() * 86400000 * 7).toISOString(),
        bio: `Creator of ${coin.name} and other innovative projects`,
        // Adding dummy data for fields expected by the replaced card component
        name: coin.name,
        symbol: coin.symbol,
        description: `Creator of ${coin.name}. This is a sample bio.`,
        currentPrice: parseFloat(coin.price || '0'),
        marketCap: parseFloat(coin.marketCap || '0'),
        holders: Math.floor(Math.random() * 5000) + 100,
        contractAddress: coin.contractAddress
      });
    }

    return acc;
  }, [] as Creator[]);

  // Filter and sort creators
  const filteredCreators = creators
    .filter(creator => 
      creator.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      creator.address.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      switch (sortBy) {
        case 'value':
          return parseFloat(b.totalValue) - parseFloat(a.totalValue);
        case 'coins':
          return b.coinsCreated - a.coinsCreated;
        case 'followers':
          return b.followers - a.followers;
        default:
          return 0;
      }
    });

  const formatValue = (value: string) => {
    const num = parseFloat(value);
    if (num >= 1000000) return `$${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `$${(num / 1000).toFixed(1)}K`;
    return `$${num.toFixed(0)}`;
  };

  const formatTime = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) return `${diffDays}d`;
    if (diffHours > 0) return `${diffHours}h`;
    return 'now';
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8 sm:mb-12 px-4">
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">Top Creators</h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto">
            Discover the most successful creators on our platform and join their growing communities.
          </p>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-col gap-4 mb-6 px-4 sm:px-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Search creators..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-full"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2">
            <Button
              variant={sortBy === 'value' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSortBy('value')}
              className="whitespace-nowrap"
            >
              <DollarSign className="w-4 h-4 mr-1" />
              Value
            </Button>
            <Button
              variant={sortBy === 'coins' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSortBy('coins')}
              className="whitespace-nowrap"
            >
              <TrendingUp className="w-4 h-4 mr-1" />
              Coins
            </Button>
            <Button
              variant={sortBy === 'followers' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSortBy('followers')}
              className="whitespace-nowrap"
            >
              <Users className="w-4 h-4 mr-1" />
              Followers
            </Button>
          </div>
        </div>

        {/* Creators List */}
        <div className="space-y-4">
          {isLoading ? (
            Array.from({ length: 10 }).map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-6 h-6 bg-muted rounded text-center text-sm font-medium">
                        {i + 1}
                      </div>
                      <div className="w-12 h-12 bg-muted rounded-full"></div>
                      <div className="space-y-2">
                        <div className="h-4 bg-muted rounded w-24"></div>
                        <div className="h-3 bg-muted rounded w-16"></div>
                      </div>
                    </div>
                    <div className="h-8 bg-muted rounded w-16"></div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : error ? (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-red-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">Error loading creators</h3>
              <p className="text-muted-foreground">
                {error instanceof Error ? error.message : "Failed to load creator data"}
              </p>
            </div>
          ) : filteredCreators.length === 0 ? (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No creators found</h3>
              <p className="text-muted-foreground">
                {searchTerm ? "Try adjusting your search terms" : "No creators have joined the platform yet"}
              </p>
            </div>
          ) : (
            filteredCreators.map((creator, index) => {
              // Dummy priceChange calculation as it's not available in the original data
              const priceChange = creator.change24h || (Math.random() - 0.5) * 20; 
              
              return (
              <Card key={creator.id} className="hover:shadow-md transition-shadow cursor-pointer mx-2 sm:mx-0" onClick={() => window.location.href = `/profile?address=${creator.address}`}>
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3 sm:space-x-4 flex-1 min-w-0">
                      {/* Rank */}
                      <div className="w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center bg-muted rounded text-xs sm:text-sm font-medium flex-shrink-0">
                        {index + 1}
                      </div>

                      {/* Avatar */}
                      <Avatar className="w-10 h-10 sm:w-12 sm:h-12 flex-shrink-0">
                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white font-semibold">
                          {creator.username.slice(1, 3).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>

                      {/* Creator Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="font-semibold text-sm sm:text-base truncate">{creator.username}</span>
                          {creator.verified && (
                            <Badge variant="secondary" className="text-xs hidden sm:inline-flex">
                              <Star className="w-3 h-3 mr-1" />
                              Verified
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-muted-foreground truncate">
                          {creator.bio}
                        </p>
                        
                        {/* Mobile Stats */}
                        <div className="flex items-center space-x-4 text-xs mt-2 sm:hidden">
                          <div className="text-center">
                            <div className="font-medium">{formatValue(creator.totalValue)}</div>
                            <div className="text-muted-foreground">Value</div>
                          </div>
                          <div className="text-center">
                            <div className="font-medium">{creator.coinsCreated}</div>
                            <div className="text-muted-foreground">Coins</div>
                          </div>
                          <div className="text-center">
                            <div className="font-medium">{creator.followers}</div>
                            <div className="text-muted-foreground">Followers</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Desktop Stats */}
                    <div className="hidden sm:flex items-center space-x-6 lg:space-x-8 text-sm">
                      {/* Market Value */}
                      <div className="text-center">
                        <div className="font-semibold text-lg">
                          {formatValue(creator.totalValue)}
                        </div>
                        <div className={`text-xs flex items-center justify-center ${
                          priceChange >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          <TrendingUp className={`w-3 h-3 mr-1 ${priceChange < 0 ? 'rotate-180' : ''}`} />
                          {priceChange >= 0 ? '+' : ''}{priceChange.toFixed(1)}%
                        </div>
                      </div>

                      {/* Social Stats */}
                      <div className="hidden lg:flex items-center space-x-4 text-center">
                        <div>
                          <div className="font-medium">{creator.coinsCreated}</div>
                          <div className="text-xs text-muted-foreground">Coins</div>
                        </div>
                        <div>
                          <div className="font-medium">{creator.followers}</div>
                          <div className="text-xs text-muted-foreground">Followers</div>
                        </div>
                        <div>
                          <div className="font-medium">{formatTime(creator.lastActive)}</div>
                          <div className="text-xs text-muted-foreground">Active</div>
                        </div>
                      </div>
                    </div>

                    {/* Action Button */}
                    <Button 
                      size="sm" 
                      className="bg-accent text-accent-foreground hover:bg-accent/90 ml-2 sm:ml-4 text-xs sm:text-sm px-2 sm:px-4"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.location.href = `/profile?address=${creator.address}`;
                      }}
                    >
                      Follow
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
            )
          )}
        </div>

        {/* Stats Summary */}
        {!isLoading && filteredCreators.length > 0 && (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 mx-2 sm:mx-0">
            <Card>
              <CardContent className="p-4 text-center">
                <div className="text-xl sm:text-2xl font-bold">{filteredCreators.length}</div>
                <div className="text-sm text-muted-foreground">Active Creators</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <div className="text-xl sm:text-2xl font-bold">
                  {formatValue(filteredCreators.reduce((sum, c) => sum + parseFloat(c.totalValue), 0).toString())}
                </div>
                <div className="text-sm text-muted-foreground">Total Value</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <div className="text-xl sm:text-2xl font-bold">
                  {filteredCreators.reduce((sum, c) => sum + c.coinsCreated, 0)}
                </div>
                <div className="text-sm text-muted-foreground">Coins Created</div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
}