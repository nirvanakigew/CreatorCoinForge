import { useState, useEffect } from "react";
import { Link, useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import WalletConnection from "@/components/WalletConnection";
import TradingInterface from "@/components/TradingInterface";
import { type CreatorCoin } from "@shared/schema";
import { type WalletState } from "@/lib/web3";
import { contractService } from "@/lib/contracts";
import { Coins, ArrowLeft, AlertTriangle, ExternalLink } from "lucide-react";

export default function Trade() {
  const [, params] = useRoute("/trade/:contractAddress");
  const contractAddress = params?.contractAddress;
  
  const [wallet, setWallet] = useState<WalletState>({
    isConnected: false,
    address: null,
    chainId: null,
    balance: null,
  });

  // Fetch coin data from our backend
  const { data: coin, isLoading, error } = useQuery<CreatorCoin>({
    queryKey: ['/api/coins/address', contractAddress],
    enabled: !!contractAddress,
  });

  if (!contractAddress) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="coin-card">
          <CardContent className="p-12 text-center">
            <AlertTriangle className="w-12 h-12 text-destructive mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Invalid Contract Address</h3>
            <p className="text-muted-foreground mb-4">
              The contract address in the URL is not valid.
            </p>
            <Link href="/explore">
              <Button>Explore Coins</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        {/* Navigation Header */}
        <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <Link href="/" className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <Coins className="w-5 h-5 text-primary-foreground" />
                </div>
                <span className="text-xl font-bold">CreatorCoin</span>
              </Link>
              <WalletConnection onConnectionChange={setWallet} />
            </div>
          </div>
        </header>

        <div className="container mx-auto px-6 py-8">
          <Card className="coin-card">
            <CardContent className="p-12 text-center">
              <AlertTriangle className="w-12 h-12 text-destructive mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Coin Not Found</h3>
              <p className="text-muted-foreground mb-4">
                The creator coin at address {contractAddress.slice(0, 6)}...{contractAddress.slice(-4)} could not be found.
              </p>
              <div className="flex gap-4 justify-center">
                <Link href="/explore">
                  <Button variant="outline">Explore Coins</Button>
                </Link>
                <Button
                  onClick={() => window.open(`https://sepolia-explorer.base.org/address/${contractAddress}`, '_blank')}
                  data-testid="button-view-contract"
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  View Contract
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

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
        {/* Back Button */}
        <div className="mb-6">
          <Link href="/explore">
            <Button variant="ghost" className="mb-4" data-testid="button-back">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Explore
            </Button>
          </Link>
        </div>

        {/* Wallet Alerts */}
        {!wallet.isConnected && (
          <Alert className="mb-8 border-primary/20 bg-primary/5">
            <Coins className="h-4 w-4 text-primary" />
            <AlertDescription className="text-primary">
              Connect your wallet to trade this creator coin and claim rewards.
            </AlertDescription>
          </Alert>
        )}

        {wallet.isConnected && wallet.chainId !== 84532 && (
          <Alert variant="destructive" className="mb-8">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Please switch to Base Sepolia testnet to trade this creator coin.
            </AlertDescription>
          </Alert>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="space-y-6">
            <Card className="coin-card">
              <CardContent className="p-6">
                <div className="flex items-center space-x-4">
                  <Skeleton className="w-16 h-16 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-6 w-48" />
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                  <div className="text-right space-y-2">
                    <Skeleton className="h-6 w-20" />
                    <Skeleton className="h-4 w-16" />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <Skeleton className="h-64 rounded-xl" />
                <Skeleton className="h-48 rounded-xl" />
              </div>
              <div className="space-y-6">
                <Skeleton className="h-96 rounded-xl" />
                <Skeleton className="h-32 rounded-xl" />
              </div>
            </div>
          </div>
        )}

        {/* Trading Interface */}
        {coin && (
          <div className="space-y-8">
            {/* Page Title */}
            <div>
              <h1 className="text-3xl font-bold mb-2">Trade {coin.name}</h1>
              <p className="text-muted-foreground">
                Buy and sell {coin.symbol} tokens with real-time pricing
              </p>
            </div>

            {/* Contract Info */}
            <Card className="coin-card">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="text-sm text-muted-foreground">Contract:</div>
                    <code className="bg-muted px-2 py-1 rounded text-sm font-mono">
                      {contractAddress}
                    </code>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(`https://sepolia-explorer.base.org/address/${contractAddress}`, '_blank')}
                    data-testid="button-view-explorer"
                  >
                    <ExternalLink className="w-4 h-4 mr-2" />
                    View on Explorer
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Trading Interface Component */}
            <TradingInterface 
              coin={coin} 
              userAddress={wallet.address || undefined}
            />
          </div>
        )}
      </div>
    </div>
  );
}
