import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import WalletConnection from "@/components/WalletConnection";
import CoinCard, { CoinCardSkeleton } from "@/components/CoinCard";
import { type CreatorCoin } from "@shared/schema";
import { type WalletState } from "@/lib/web3";
import { Coins, Search, Plus, Compass, Gift, Book, TrendingUp, Users, BarChart3, Shield, Cloud, Layers, Menu, X } from "lucide-react";

export default function Home() {
  const [wallet, setWallet] = useState<WalletState>({
    isConnected: false,
    address: null,
    chainId: null,
    balance: null,
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Fetch trending coins
  const { data: coins = [], isLoading } = useQuery<CreatorCoin[]>({
    queryKey: ['/api/coins'],
  });

  // Filter coins for trending (top 3 by market cap)
  const trendingCoins = coins
    .sort((a, b) => parseFloat(b.marketCap || "0") - parseFloat(a.marketCap || "0"))
    .slice(0, 3);

  const handleCoinView = (coin: CreatorCoin) => {
    window.location.href = `/trade/${coin.contractAddress}`;
  };

  const stats = [
    { label: "Creator Coins", value: "1,247", icon: TrendingUp },
    { label: "Volume Traded", value: "$2.4M", icon: BarChart3 },
    { label: "Active Creators", value: "892", icon: Users },
    { label: "Rewards Claimed", value: "$180K", icon: Gift },
  ];

  const features = [
    {
      icon: TrendingUp,
      title: "Upgradeable Contracts",
      description: "UUPS proxy pattern allows you to upgrade your coin's functionality over time while preserving holder balances.",
    },
    {
      icon: Shield,
      title: "Gasless Transactions", 
      description: "ERC2771 meta-transaction support enables gasless trading for your community using relayer services.",
    },
    {
      icon: BarChart3,
      title: "Fee-on-Transfer",
      description: "Earn revenue on every transfer with customizable creator and protocol fees automatically distributed.",
    },
    {
      icon: Cloud,
      title: "IPFS Media Storage",
      description: "Decentralized storage for your artwork, music, and videos with permanent URI linking to your token.",
    },
    {
      icon: Layers,
      title: "Multicall Support", 
      description: "Bundle multiple operations in a single transaction to save gas and improve user experience.",
    },
    {
      icon: Shield,
      title: "Operator Filtering",
      description: "Control which addresses can interact with your tokens for enhanced security and compliance.",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            {/* Logo and Navigation */}
            <div className="flex items-center space-x-8">
              <Link href="/" className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <Coins className="w-5 h-5 text-primary-foreground" />
                </div>
                <span className="text-xl font-bold">CreatorCoin</span>
              </Link>
              
              <nav className="hidden md:flex items-center space-x-6">
                <Link href="/explore" className="text-muted-foreground hover:text-foreground transition-colors">
                  Explore
                </Link>
                <Link href="/create" className="text-muted-foreground hover:text-foreground transition-colors">
                  Create
                </Link>
                <Link href="/dashboard" className="text-muted-foreground hover:text-foreground transition-colors">
                  Rewards
                </Link>
                <a href="#docs" className="text-muted-foreground hover:text-foreground transition-colors">
                  Docs
                </a>
              </nav>
            </div>

            {/* Search and Actions */}
            <div className="flex items-center space-x-4">
              <div className="hidden md:flex items-center bg-muted rounded-lg px-3 py-2 min-w-72">
                <Search className="w-4 h-4 text-muted-foreground mr-2" />
                <Input
                  type="text"
                  placeholder="Search creator coins..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-transparent border-none outline-none flex-1 text-sm focus-visible:ring-0"
                  data-testid="input-search-coins"
                />
              </div>
              
              <Button 
                variant="ghost" 
                size="sm"
                className="md:hidden"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                data-testid="button-mobile-menu"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </Button>
              
              <Button 
                variant="ghost" 
                size="sm"
                className="md:hidden"
                data-testid="button-mobile-search"
              >
                <Search className="w-4 h-4" />
              </Button>
              
              <WalletConnection onConnectionChange={setWallet} />
            </div>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden mt-4 pb-4 border-t border-border pt-4">
              <nav className="flex flex-col space-y-2">
                <Link href="/explore" className="text-muted-foreground hover:text-foreground py-2">
                  Explore
                </Link>
                <Link href="/create" className="text-muted-foreground hover:text-foreground py-2">
                  Create
                </Link>
                <Link href="/dashboard" className="text-muted-foreground hover:text-foreground py-2">
                  Rewards
                </Link>
                <a href="#docs" className="text-muted-foreground hover:text-foreground py-2">
                  Docs
                </a>
              </nav>
            </div>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative py-20 overflow-hidden">
        {/* Background with glowing orbs */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-accent/5"></div>
        <div className="absolute top-20 left-20 w-72 h-72 bg-primary/20 rounded-full blur-3xl opacity-50"></div>
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-accent/20 rounded-full blur-3xl opacity-50"></div>
        
        <div className="container mx-auto px-6 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-5xl md:text-7xl font-bold mb-6 gradient-text">
              Create. Trade. Earn.
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground mb-8 leading-relaxed">
              Launch your creator economy with upgradeable tokens backed by your content. 
              <br className="hidden md:block" />Built on Base with Zora-style media integration.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
              <Link href="/create">
                <Button 
                  size="lg" 
                  className="bg-primary text-primary-foreground hover:bg-primary px-8 py-4 text-lg font-semibold"
                  data-testid="button-create-coin"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Create Your Coin
                </Button>
              </Link>
              <Link href="/explore">
                <Button 
                  variant="outline" 
                  size="lg"
                  className="px-8 py-4 text-lg font-semibold"
                  data-testid="button-explore-coins"
                >
                  <Compass className="w-5 h-5 mr-2" />
                  Explore Coins
                </Button>
              </Link>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-2xl mx-auto">
              {stats.map((stat, index) => (
                <div key={index} className="text-center">
                  <div className="text-2xl font-bold text-primary" data-testid={`stat-value-${index}`}>
                    {stat.value}
                  </div>
                  <div className="text-sm text-muted-foreground">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Trending Creator Coins */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-6">
          <div className="flex items-center justify-between mb-12">
            <div>
              <h2 className="text-3xl font-bold mb-2">Trending Creator Coins</h2>
              <p className="text-muted-foreground">Discover the most popular coins this week</p>
            </div>
            <Link href="/explore">
              <Button variant="ghost" className="text-primary hover:text-primary/80">
                View All <TrendingUp className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <CoinCardSkeleton key={i} />
              ))
            ) : trendingCoins.length > 0 ? (
              trendingCoins.map((coin) => (
                <CoinCard
                  key={coin.id}
                  coin={coin}
                  onView={handleCoinView}
                  onBuy={handleCoinView}
                />
              ))
            ) : (
              <div className="col-span-3 text-center py-12">
                <Coins className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Coins Yet</h3>
                <p className="text-muted-foreground">Be the first to create a creator coin!</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="container mx-auto px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold mb-4">Built for Creators</h2>
              <p className="text-xl text-muted-foreground">Advanced features powered by smart contracts</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {features.map((feature, index) => (
                <Card key={index} className="coin-card p-6">
                  <CardContent className="p-0">
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                      <feature.icon className="w-6 h-6 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
                    <p className="text-muted-foreground">{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-16 border-t border-border bg-muted/30">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Brand */}
            <div className="col-span-1 md:col-span-2">
              <Link href="/" className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <Coins className="w-5 h-5 text-primary-foreground" />
                </div>
                <span className="text-xl font-bold">CreatorCoin</span>
              </Link>
              <p className="text-muted-foreground mb-6 max-w-md">
                The premier platform for launching and trading creator economy tokens. 
                Built with cutting-edge Web3 technology and inspired by Zora's creative vision.
              </p>
              <div className="flex space-x-4">
                <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/></svg>
                </a>
                <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                  <Book className="w-5 h-5" />
                </a>
              </div>
            </div>

            {/* Product */}
            <div>
              <h3 className="font-semibold mb-4">Product</h3>
              <ul className="space-y-2 text-muted-foreground">
                <li><Link href="/explore" className="hover:text-foreground transition-colors">Explore Coins</Link></li>
                <li><Link href="/create" className="hover:text-foreground transition-colors">Create Token</Link></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Trading</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Analytics</a></li>
              </ul>
            </div>

            {/* Developers */}
            <div>
              <h3 className="font-semibold mb-4">Developers</h3>
              <ul className="space-y-2 text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition-colors">Documentation</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Smart Contracts</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">SDK</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">GitHub</a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-border pt-8 mt-8">
            <div className="flex flex-col md:flex-row items-center justify-between">
              <p className="text-muted-foreground text-sm mb-4 md:mb-0">
                © 2024 CreatorCoin. Built on Base with ❤️ for creators.
              </p>
              <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                <a href="#" className="hover:text-foreground transition-colors">Privacy Policy</a>
                <a href="#" className="hover:text-foreground transition-colors">Terms of Service</a>
                <div className="flex items-center space-x-2">
                  <span>Deployed on</span>
                  <Badge variant="secondary" className="bg-primary/10 text-primary">
                    Base Sepolia
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
