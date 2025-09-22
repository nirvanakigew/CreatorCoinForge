
import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Search as SearchIcon, 
  Coins, 
  Users, 
  Filter, 
  TrendingUp, 
  Clock,
  Star,
  ArrowUpDown
} from "lucide-react";
import CoinCard from '@/components/CoinCard';
import FollowButton from '@/components/FollowButton';
import { useAccount } from 'wagmi';
import { socialService } from '@/lib/social';

interface SearchFilters {
  sortBy: 'name' | 'price' | 'marketCap' | 'volume' | 'newest';
  category: 'all' | 'featured' | 'trending';
  minPrice?: number;
  maxPrice?: number;
}

export default function Search() {
  const { address } = useAccount();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [filters, setFilters] = useState<SearchFilters>({
    sortBy: 'newest',
    category: 'all'
  });
  const [debouncedQuery, setDebouncedQuery] = useState('');

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Search coins
  const { data: searchResults, isLoading: coinsLoading } = useQuery({
    queryKey: ['search-coins', debouncedQuery, filters],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: '1',
        limit: '50'
      });
      
      if (debouncedQuery) {
        params.append('search', debouncedQuery);
      }
      
      const response = await fetch(`/api/coins?${params}`);
      if (!response.ok) throw new Error('Failed to search coins');
      const data = await response.json();
      
      let coins = data.coins || [];
      
      // Filter by search query if present
      if (debouncedQuery) {
        coins = coins.filter((coin: any) => 
          coin.name.toLowerCase().includes(debouncedQuery.toLowerCase()) ||
          coin.symbol.toLowerCase().includes(debouncedQuery.toLowerCase()) ||
          coin.description?.toLowerCase().includes(debouncedQuery.toLowerCase())
        );
      }
      
      // Apply sorting
      switch (filters.sortBy) {
        case 'name':
          coins.sort((a: any, b: any) => a.name.localeCompare(b.name));
          break;
        case 'newest':
          coins.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          break;
        case 'price':
          coins.sort((a: any, b: any) => parseFloat(b.currentPrice || '0') - parseFloat(a.currentPrice || '0'));
          break;
        default:
          break;
      }
      
      return coins;
    },
    enabled: true,
  });

  // Search users (mock data for now, you can implement user search in backend)
  const { data: userResults } = useQuery({
    queryKey: ['search-users', debouncedQuery],
    queryFn: async () => {
      if (!debouncedQuery || debouncedQuery.length < 2) return [];
      
      // Mock user data - in a real app, you'd search your users table
      const mockUsers = [
        {
          id: '1',
          address: '0x1234567890123456789012345678901234567890',
          username: `Creator_${debouncedQuery}`,
          bio: 'Crypto creator and trader',
          followersCount: 125,
          followingCount: 89
        },
        {
          id: '2', 
          address: '0x2345678901234567890123456789012345678901',
          username: `User_${debouncedQuery}`,
          bio: 'Building the future of creator coins',
          followersCount: 234,
          followingCount: 156
        }
      ].filter(user => 
        user.username.toLowerCase().includes(debouncedQuery.toLowerCase())
      );
      
      return mockUsers;
    },
    enabled: debouncedQuery.length >= 2,
  });

  // Recent/trending searches (mock data)
  const trendingSearches = [
    'TESTTOKEN', 'Creator Coin', 'NFT', 'DeFi', 'Gaming'
  ];

  const recentSearches = [
    'HELO', 'TEXT', 'Popular'
  ];

  return (
    <Layout>
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        {/* Search Header */}
        <div className="space-y-4">
          <div className="relative">
            <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search coins, users, or keywords..."
              className="pl-10 h-12 text-lg"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          {/* Quick filters */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-2">
            <Button
              variant={filters.sortBy === 'newest' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilters(prev => ({ ...prev, sortBy: 'newest' }))}
            >
              <Clock className="w-4 h-4 mr-1" />
              Newest
            </Button>
            <Button
              variant={filters.sortBy === 'price' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilters(prev => ({ ...prev, sortBy: 'price' }))}
            >
              <TrendingUp className="w-4 h-4 mr-1" />
              Price
            </Button>
            <Button
              variant={filters.sortBy === 'name' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilters(prev => ({ ...prev, sortBy: 'name' }))}
            >
              <ArrowUpDown className="w-4 h-4 mr-1" />
              Name
            </Button>
          </div>
        </div>

        {/* Search Results or Empty State */}
        {!searchQuery ? (
          <div className="space-y-6">
            {/* Trending Searches */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center">
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Trending Searches
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {trendingSearches.map((term) => (
                    <Badge
                      key={term}
                      variant="secondary"
                      className="cursor-pointer hover:bg-gray-200"
                      onClick={() => setSearchQuery(term)}
                    >
                      {term}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Recent Searches */}
            {recentSearches.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center">
                    <Clock className="w-4 h-4 mr-2" />
                    Recent Searches
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((term) => (
                      <Badge
                        key={term}
                        variant="outline"
                        className="cursor-pointer hover:bg-gray-50"
                        onClick={() => setSearchQuery(term)}
                      >
                        {term}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Popular Coins */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center">
                  <Star className="w-4 h-4 mr-2" />
                  Popular Coins
                </CardTitle>
              </CardHeader>
              <CardContent>
                {searchResults && searchResults.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {searchResults.slice(0, 4).map((coin: any) => (
                      <CoinCard key={coin.id} coin={coin} />
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No popular coins to display</p>
                )}
              </CardContent>
            </Card>
          </div>
        ) : (
          /* Search Results Tabs */
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="coins">
                <Coins className="w-4 h-4 mr-2" />
                Coins ({searchResults?.length || 0})
              </TabsTrigger>
              <TabsTrigger value="users">
                <Users className="w-4 h-4 mr-2" />
                Users ({userResults?.length || 0})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="space-y-6">
              {/* Combined Results */}
              {coinsLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                  <p className="text-gray-500">Searching...</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Coins Results */}
                  {searchResults && searchResults.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold mb-4 flex items-center">
                        <Coins className="w-5 h-5 mr-2" />
                        Coins ({searchResults.length})
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {searchResults.map((coin: any) => (
                          <CoinCard key={coin.id} coin={coin} />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Users Results */}
                  {userResults && userResults.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold mb-4 flex items-center">
                        <Users className="w-5 h-5 mr-2" />
                        Users ({userResults.length})
                      </h3>
                      <div className="space-y-3">
                        {userResults.map((user: any) => (
                          <Card key={user.id}>
                            <CardContent className="flex items-center justify-between p-4">
                              <div className="flex items-center space-x-3">
                                <Avatar className="w-12 h-12">
                                  <AvatarImage src={user.profileImageUrl} />
                                  <AvatarFallback>
                                    {user.username?.[0] || user.address?.slice(2, 4).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <h4 className="font-medium">{user.username}</h4>
                                  <p className="text-sm text-gray-500 font-mono">
                                    {user.address?.slice(0, 6)}...{user.address?.slice(-4)}
                                  </p>
                                  <p className="text-sm text-gray-600">{user.bio}</p>
                                  <div className="flex items-center space-x-4 mt-1">
                                    <span className="text-xs text-gray-500">
                                      {user.followersCount} followers
                                    </span>
                                    <span className="text-xs text-gray-500">
                                      {user.followingCount} following
                                    </span>
                                  </div>
                                </div>
                              </div>
                              {address && address !== user.address && (
                                <FollowButton userId={user.address} userAddress={address} />
                              )}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* No Results */}
                  {(!searchResults || searchResults.length === 0) && (!userResults || userResults.length === 0) && (
                    <Card>
                      <CardContent className="flex flex-col items-center justify-center py-12">
                        <SearchIcon className="w-12 h-12 text-gray-400 mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 mb-2">No results found</h3>
                        <p className="text-gray-500 text-center">
                          Try adjusting your search terms or browse popular coins instead.
                        </p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="coins">
              {searchResults && searchResults.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {searchResults.map((coin: any) => (
                    <CoinCard key={coin.id} coin={coin} />
                  ))}
                </div>
              ) : (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <Coins className="w-12 h-12 text-gray-400 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No coins found</h3>
                    <p className="text-gray-500 text-center">
                      No coins match your search criteria. Try different keywords.
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="users">
              {userResults && userResults.length > 0 ? (
                <div className="space-y-3">
                  {userResults.map((user: any) => (
                    <Card key={user.id}>
                      <CardContent className="flex items-center justify-between p-4">
                        <div className="flex items-center space-x-3">
                          <Avatar className="w-12 h-12">
                            <AvatarImage src={user.profileImageUrl} />
                            <AvatarFallback>
                              {user.username?.[0] || user.address?.slice(2, 4).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <h4 className="font-medium">{user.username}</h4>
                            <p className="text-sm text-gray-500 font-mono">
                              {user.address?.slice(0, 6)}...{user.address?.slice(-4)}
                            </p>
                            <p className="text-sm text-gray-600">{user.bio}</p>
                            <div className="flex items-center space-x-4 mt-1">
                              <span className="text-xs text-gray-500">
                                {user.followersCount} followers
                              </span>
                              <span className="text-xs text-gray-500">
                                {user.followingCount} following
                              </span>
                            </div>
                          </div>
                        </div>
                        {address && address !== user.address && (
                          <FollowButton userId={user.address} userAddress={address} />
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <Users className="w-12 h-12 text-gray-400 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No users found</h3>
                    <p className="text-gray-500 text-center">
                      No users match your search criteria. Try different keywords.
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </Layout>
  );
}
