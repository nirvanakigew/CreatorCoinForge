import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import WalletConnection from "@/components/WalletConnection";
import CreateCoinForm from "@/components/CreateCoinForm";
import { type WalletState } from "@/lib/web3";
import { Coins, AlertCircle, CheckCircle, Rocket, ArrowLeft } from "lucide-react";

export default function Create() {
  const [, setLocation] = useLocation();
  const [wallet, setWallet] = useState<WalletState>({
    isConnected: false,
    address: null,
    chainId: null,
    balance: null,
  });

  const handleSuccess = (coinAddress: string) => {
    // Redirect to the trading page for the new coin
    setLocation(`/trade/${coinAddress}`);
  };

  const isBaseSepolia = wallet.chainId === 84532;
  const hasInsufficientBalance = wallet.balance && parseFloat(wallet.balance) < 0.01;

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
                <Link href="/create" className="text-foreground font-medium">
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
          <Link href="/">
            <Button variant="ghost" className="mb-4" data-testid="button-back">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
        </div>

        {/* Page Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center">
              <Rocket className="w-8 h-8 text-primary" />
            </div>
          </div>
          <h1 className="text-4xl font-bold mb-4">Launch Your Creator Coin</h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Deploy your upgradeable ERC20 token with built-in fees and media support. 
            Start building your creator economy today.
          </p>
        </div>

        {/* Wallet Status Alerts */}
        {!wallet.isConnected && (
          <Alert className="mb-8 border-primary/20 bg-primary/5">
            <AlertCircle className="h-4 w-4 text-primary" />
            <AlertDescription className="text-primary">
              Connect your wallet to deploy a creator coin. Make sure you're on Base Sepolia testnet.
            </AlertDescription>
          </Alert>
        )}

        {wallet.isConnected && !isBaseSepolia && (
          <Alert variant="destructive" className="mb-8">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Please switch to Base Sepolia testnet to deploy your creator coin.
            </AlertDescription>
          </Alert>
        )}

        {wallet.isConnected && isBaseSepolia && hasInsufficientBalance && (
          <Alert variant="destructive" className="mb-8">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              You need at least 0.01 ETH to deploy a creator coin. Get testnet ETH from a Base Sepolia faucet.
            </AlertDescription>
          </Alert>
        )}

        {wallet.isConnected && isBaseSepolia && !hasInsufficientBalance && (
          <Alert className="mb-8 border-accent/20 bg-accent/5">
            <CheckCircle className="h-4 w-4 text-accent" />
            <AlertDescription className="text-accent">
              Wallet connected and ready to deploy! You're on Base Sepolia with sufficient balance.
            </AlertDescription>
          </Alert>
        )}

        {/* Prerequisites Card */}
        <Card className="coin-card mb-8">
          <CardHeader>
            <CardTitle className="flex items-center">
              <CheckCircle className="w-5 h-5 mr-2 text-accent" />
              Prerequisites
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex items-center space-x-3">
                <div className={`w-3 h-3 rounded-full ${wallet.isConnected ? 'bg-accent' : 'bg-muted'}`} />
                <span className={wallet.isConnected ? 'text-foreground' : 'text-muted-foreground'}>
                  Wallet Connected
                </span>
              </div>
              <div className="flex items-center space-x-3">
                <div className={`w-3 h-3 rounded-full ${isBaseSepolia ? 'bg-accent' : 'bg-muted'}`} />
                <span className={isBaseSepolia ? 'text-foreground' : 'text-muted-foreground'}>
                  Base Sepolia Network
                </span>
              </div>
              <div className="flex items-center space-x-3">
                <div className={`w-3 h-3 rounded-full ${!hasInsufficientBalance ? 'bg-accent' : 'bg-muted'}`} />
                <span className={!hasInsufficientBalance ? 'text-foreground' : 'text-muted-foreground'}>
                  Sufficient Balance
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Form */}
        <div className="max-w-4xl mx-auto">
          {wallet.isConnected && isBaseSepolia && !hasInsufficientBalance ? (
            <CreateCoinForm onSuccess={handleSuccess} />
          ) : (
            <Card className="coin-card">
              <CardContent className="p-12 text-center">
                <Rocket className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Ready to Deploy?</h3>
                <p className="text-muted-foreground mb-6">
                  Complete the prerequisites above to start creating your creator coin.
                </p>
                {!wallet.isConnected && (
                  <p className="text-sm text-muted-foreground">
                    Connect your wallet to get started.
                  </p>
                )}
                {wallet.isConnected && !isBaseSepolia && (
                  <p className="text-sm text-muted-foreground">
                    Switch to Base Sepolia testnet to continue.
                  </p>
                )}
                {wallet.isConnected && isBaseSepolia && hasInsufficientBalance && (
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      Get testnet ETH to pay for deployment gas fees.
                    </p>
                    <Button 
                      variant="outline" 
                      onClick={() => window.open('https://www.alchemy.com/faucets/base-sepolia', '_blank')}
                      data-testid="button-get-testnet-eth"
                    >
                      Get Testnet ETH
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12 max-w-6xl mx-auto">
          <Card className="coin-card">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Coins className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">Upgradeable Tokens</h3>
              <p className="text-sm text-muted-foreground">
                Your tokens use UUPS proxy pattern for future upgrades while preserving holder balances.
              </p>
            </CardContent>
          </Card>

          <Card className="coin-card">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-accent" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 0L1.5 6v12L12 24l10.5-6V6L12 0z"/>
                </svg>
              </div>
              <h3 className="font-semibold mb-2">IPFS Storage</h3>
              <p className="text-sm text-muted-foreground">
                Your media content is stored on IPFS for permanent, decentralized access.
              </p>
            </CardContent>
          </Card>

          <Card className="coin-card">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-primary" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                </svg>
              </div>
              <h3 className="font-semibold mb-2">Creator Rewards</h3>
              <p className="text-sm text-muted-foreground">
                Earn fees on every transfer and build sustainable creator economy revenue.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
