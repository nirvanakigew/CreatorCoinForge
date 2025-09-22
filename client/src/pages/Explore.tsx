import { useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import WalletConnection from "@/components/WalletConnection";
import CoinCard, { CoinCardSkeleton } from "@/components/CoinCard";
import { type CreatorCoin } from "@shared/schema";
import { type WalletState } from "@/lib/web3";
import { Search, Filter, TrendingUp, Coins, Grid, List, SlidersHorizontal } from "lucide-react";

type SortBy = "marketCap" | "volume" | "holders" | "created" | "name";
type FilterBy = "all" | "art" | "music" | "photography" | "video";

export default function Explore() {
  const [wallet, setWallet] = useState<WalletState>({
    isConnected: false,
    address: null,
    chainId: null,
    balance: null,
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("marketCap");
  const [filterBy, setFilterBy] = useState<FilterBy>("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Fetch all coins
  const { data: coins = [], isLoading } = useQuery<CreatorCoin[]>({
    queryKey: ['/api/coins'],
  });

  // Filter and sort coins
  const filteredCoins = coins
    .filter(coin => {
      const matchesSearch = coin.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           coin.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           coin.creatorAddress.toLowerCase().includes(searchQuery.toLowerCase());
      
      // Simple category filtering based on name/description keywords
      if (filterBy === "all") return matchesSearch;
      
      const keywords = {
        art: ["art", "digital", "nft", "creative", "design"],
        music: ["music", "audio", "sound", "beat", "song"],
        photography: ["photo", "camera", "picture", "image", "visual"],
        video: ["video", "film", "movie", "content", "stream"]
      };
      
      const categoryKeywords = keywords[filterBy] || [];
      const matchesCategory = categoryKeywords.some(keyword => 
        coin.name.toLowerCase().includes(keyword) ||
        (coin.description && coin.description.toLowerCase().includes(keyword))
      );
      
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "marketCap":
          return parseFloat(b.marketCap || "0") - parseFloat(a.marketCap || "0");
        case "volume":
          return parseFloat(b.volume24h || "0") - parseFloat(a.volume24h || "0");
        case "holders":
          return (b.holders || 0) - (a.holders || 0);
        case "created":
          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        case "name":
          return a.name.localeCompare(b.name);
        default:
          return 0;
      }
    });

  const handleCoinView = (coin: CreatorCoin) => {
    window.location.href = `/trade/${coin.contractAddress}`;
  };

  const stats = [
    { label: "Total Coins", value: coins.length.toString() },
    { label: "Total Volume", value: `$${coins.reduce((sum, coin) => sum + parseFloat(coin.volume24h || "0"), 0).toFixed(0)}` },
    { label: "Active Creators", value: new Set(coins.map(coin => coin.creatorAddress)).size.toString() },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-8">
              <Link href="/" className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <Coins className="w-5 h-5 text-primary-foreground" />
                </div>
                <span className="text-xl font-bold">CreatorCoin</span>
              </Link>
              
              <nav className="hidden md:flex items-center space-x-6">
                <Link href="/explore" className="text-foreground font-medium">
                  Explore
                </Link>
                <Link href="/create" className="text-muted-foreground hover:text-foreground transition-colors">
                  Create
                </Link>
                <Link href="/dashboard" className="text-muted-foreground hover:text-foreground transition-colors">
                  Rewards
                </Link>
              </nav>
            </div>

            <WalletConnection onConnectionChange={setWallet} />
          </div>
        </div>
      </header>

      <div className="container mx-auto px-6 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Explore Creator Coins</h1>
          <p className="text-xl text-muted-foreground">
            Discover and trade tokens from your favorite creators
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {stats.map((stat, index) => (
            <Card key={index} className="coin-card">
              <CardContent className="p-6">
                <div className="text-2xl font-bold text-primary" data-testid={`stat-${index}`}>
                  {stat.value}
                </div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters and Search */}
        <Card className="coin-card mb-8">
          <CardHeader>
            <CardTitle className="flex items-center">
              <SlidersHorizontal className="w-5 h-5 mr-2" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
              {/* Search */}
              <div className="md:col-span-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name, symbol, or creator..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                    data-testid="input-search"
                  />
                </div>
              </div>

              {/* Category Filter */}
              <Select value={filterBy} onValueChange={(value) => setFilterBy(value as FilterBy)}>
                <SelectTrigger data-testid="select-category">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="art">Digital Art</SelectItem>
                  <SelectItem value="music">Music</SelectItem>
                  <SelectItem value="photography">Photography</SelectItem>
                  <SelectItem value="video">Video</SelectItem>
                </SelectContent>
              </Select>

              {/* Sort */}
              <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortBy)}>
                <SelectTrigger data-testid="select-sort">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="marketCap">Market Cap</SelectItem>
                  <SelectItem value="volume">Volume</SelectItem>
                  <SelectItem value="holders">Holders</SelectItem>
                  <SelectItem value="created">Recently Created</SelectItem>
                  <SelectItem value="name">Name</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* View Mode and Results Count */}
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                Showing {filteredCoins.length} of {coins.length} coins
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant={viewMode === "grid" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setViewMode("grid")}
                  data-testid="button-grid-view"
                >
                  <Grid className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setViewMode("list")}
                  data-testid="button-list-view"
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Active Filters */}
            {(searchQuery || filterBy !== "all" || sortBy !== "marketCap") && (
              <div className="flex items-center space-x-2 mt-4">
                <span className="text-sm text-muted-foreground">Active filters:</span>
                {searchQuery && (
                  <Badge variant="secondary" className="flex items-center">
                    Search: {searchQuery}
                    <button 
                      onClick={() => setSearchQuery("")}
                      className="ml-1 hover:text-destructive"
                    >
                      ×
                    </button>
                  </Badge>
                )}
                {filterBy !== "all" && (
                  <Badge variant="secondary" className="flex items-center">
                    Category: {filterBy}
                    <button 
                      onClick={() => setFilterBy("all")}
                      className="ml-1 hover:text-destructive"
                    >
                      ×
                    </button>
                  </Badge>
                )}
                {sortBy !== "marketCap" && (
                  <Badge variant="secondary" className="flex items-center">
                    Sort: {sortBy}
                    <button 
                      onClick={() => setSortBy("marketCap")}
                      className="ml-1 hover:text-destructive"
                    >
                      ×
                    </button>
                  </Badge>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("");
                    setFilterBy("all");
                    setSortBy("marketCap");
                  }}
                  data-testid="button-clear-filters"
                >
                  Clear All
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Coins Grid/List */}
        {isLoading ? (
          <div className={viewMode === "grid" ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" : "space-y-4"}>
            {Array.from({ length: 6 }).map((_, i) => (
              <CoinCardSkeleton key={i} />
            ))}
          </div>
        ) : filteredCoins.length > 0 ? (
          <div className={viewMode === "grid" ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" : "space-y-4"}>
            {filteredCoins.map((coin) => (
              <CoinCard
                key={coin.id}
                coin={coin}
                onView={handleCoinView}
                onBuy={handleCoinView}
                className={viewMode === "list" ? "md:flex md:space-x-4" : ""}
              />
            ))}
          </div>
        ) : (
          <Card className="coin-card">
            <CardContent className="p-12 text-center">
              <Filter className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No coins found</h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery || filterBy !== "all" 
                  ? "Try adjusting your search or filters" 
                  : "No creator coins have been deployed yet"
                }
              </p>
              {searchQuery || filterBy !== "all" ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchQuery("");
                    setFilterBy("all");
                  }}
                  data-testid="button-reset-search"
                >
                  Clear Filters
                </Button>
              ) : (
                <Link href="/create">
                  <Button data-testid="button-create-first">
                    Create the First Coin
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>
        )}

        {/* Load More (if needed for pagination) */}
        {filteredCoins.length > 0 && filteredCoins.length < coins.length && (
          <div className="text-center mt-8">
            <Button variant="outline" size="lg" data-testid="button-load-more">
              Load More Coins
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
