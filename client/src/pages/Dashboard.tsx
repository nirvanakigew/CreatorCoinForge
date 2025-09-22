import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import WalletConnection from "@/components/WalletConnection";
import CreatorDashboard from "@/components/CreatorDashboard";
import { type WalletState } from "@/lib/web3";
import { Coins, AlertCircle, Plus, TrendingUp } from "lucide-react";

export default function Dashboard() {
  const [wallet, setWallet] = useState<WalletState>({
    isConnected: false,
    address: null,
    chainId: null,
    balance: null,
  });

  const handleCreateNew = () => {
    window.location.href = "/create";
  };

  const isBaseSepolia = wallet.chainId === 84532;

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
                <Link href="/explore" className="text-muted-foreground hover:text-foreground transition-colors">
                  Explore
                </Link>
                <Link href="/create" className="text-muted-foreground hover:text-foreground transition-colors">
                  Create
                </Link>
                <Link href="/dashboard" className="text-foreground font-medium">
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
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-4xl font-bold mb-2">Creator Dashboard</h1>
              <p className="text-xl text-muted-foreground">
                Manage your coins and track your earnings
              </p>
            </div>
            <div className="hidden md:block">
              <Link href="/create">
                <Button 
                  className="bg-primary text-primary-foreground hover:bg-primary"
                  data-testid="button-create-coin-header"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create New Coin
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Wallet Status Alerts */}
        {!wallet.isConnected && (
          <Alert className="mb-8 border-primary/20 bg-primary/5">
            <AlertCircle className="h-4 w-4 text-primary" />
            <AlertDescription className="text-primary">
              Connect your wallet to view your creator dashboard and manage your coins.
            </AlertDescription>
          </Alert>
        )}

        {wallet.isConnected && !isBaseSepolia && (
          <Alert variant="destructive" className="mb-8">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Please switch to Base Sepolia testnet to access your creator dashboard.
            </AlertDescription>
          </Alert>
        )}

        {/* Dashboard Content */}
        {wallet.isConnected && wallet.address ? (
          <CreatorDashboard 
            creatorAddress={wallet.address} 
            onCreateNew={handleCreateNew}
          />
        ) : (
          <div className="text-center py-16">
            <div className="max-w-md mx-auto">
              <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <TrendingUp className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-2xl font-bold mb-4">Welcome to Your Dashboard</h3>
              <p className="text-muted-foreground mb-8">
                Connect your wallet to view your creator coins, track earnings, and manage your creator economy.
              </p>
              
              {!wallet.isConnected ? (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Connect your wallet to get started
                  </p>
                  <div className="flex justify-center">
                    <WalletConnection onConnectionChange={setWallet} />
                  </div>
                </div>
              ) : !isBaseSepolia ? (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Switch to Base Sepolia testnet to access your dashboard
                  </p>
                </div>
              ) : null}

              {/* Quick Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
                <Link href="/create" className="block">
                  <Button 
                    variant="outline" 
                    className="w-full"
                    disabled={!wallet.isConnected || !isBaseSepolia}
                    data-testid="button-create-first-coin"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Create Your First Coin
                  </Button>
                </Link>
                <Link href="/explore" className="block">
                  <Button variant="outline" className="w-full" data-testid="button-explore-others">
                    <Coins className="w-4 h-4 mr-2" />
                    Explore Other Coins
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Create Button */}
        {wallet.isConnected && isBaseSepolia && (
          <div className="md:hidden fixed bottom-6 right-6">
            <Link href="/create">
              <Button 
                size="lg"
                className="rounded-full shadow-lg bg-primary text-primary-foreground hover:bg-primary"
                data-testid="button-create-coin-mobile"
              >
                <Plus className="w-5 h-5" />
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
