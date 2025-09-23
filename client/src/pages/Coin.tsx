
import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, ExternalLink, DollarSign, Users, TrendingUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Layout from "@/components/Layout";

interface CoinDetails {
  id: string;
  name: string;
  symbol: string;
  contractAddress: string;
  creator: string;
  description: string;
  mediaURI?: string;
  initialSupply: string;
  createdAt: string;
  creatorFeeBps?: number;
  protocolFeeBps?: number;
}

export default function Coin() {
  const { address } = useParams();
  const [coin, setCoin] = useState<CoinDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    if (address) {
      fetchCoin(address);
    }
  }, [address]);

  const fetchCoin = async (coinAddress: string) => {
    try {
      setLoading(true);
      
      // Try to fetch from API first
      const response = await fetch(`/api/coins/${coinAddress}`);
      
      if (response.ok) {
        const data = await response.json();
        setCoin(data);
        return;
      }
      
      // If API fails, create a minimal coin object with the address
      const fallbackCoin: CoinDetails = {
        id: coinAddress,
        name: "Unknown Token",
        symbol: "UNKNOWN",
        contractAddress: coinAddress,
        creator: "Unknown",
        description: "Token information could not be loaded due to network issues. This may be due to RPC rate limiting.",
        mediaURI: undefined,
        initialSupply: "1000000",
        createdAt: new Date().toISOString(),
        creatorFeeBps: 200,
        protocolFeeBps: 200
      };
      
      setCoin(fallbackCoin);
      
      toast({
        title: "Limited Information Available",
        description: "Token details couldn't be fully loaded. Contract address is valid but network requests are rate limited.",
        variant: "default",
      });
      
    } catch (error) {
      console.error("Error fetching coin:", error);
      
      // Even on complete failure, show something if we have a valid address
      if (coinAddress && coinAddress.length === 42 && coinAddress.startsWith('0x')) {
        const fallbackCoin: CoinDetails = {
          id: coinAddress,
          name: "Unknown Token",
          symbol: "UNKNOWN", 
          contractAddress: coinAddress,
          creator: "Unknown",
          description: "Token information could not be loaded. Please try again later.",
          mediaURI: undefined,
          initialSupply: "1000000",
          createdAt: new Date().toISOString(),
          creatorFeeBps: 200,
          protocolFeeBps: 200
        };
        
        setCoin(fallbackCoin);
        
        toast({
          title: "Network Error",
          description: "Unable to load token details due to network issues.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Invalid Token Address",
          description: "This token address appears to be invalid.",
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto p-6">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-muted rounded w-48"></div>
            <Card>
              <CardHeader>
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-16 bg-muted rounded-full"></div>
                  <div className="space-y-2">
                    <div className="h-6 bg-muted rounded w-32"></div>
                    <div className="h-4 bg-muted rounded w-20"></div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="h-4 bg-muted rounded"></div>
                  <div className="h-4 bg-muted rounded w-3/4"></div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </Layout>
    );
  }

  if (!coin) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto p-6 text-center">
          <div className="space-y-4">
            <h1 className="text-2xl font-bold">Coin not found</h1>
            <p className="text-muted-foreground">This creator coin could not be found.</p>
            <Button onClick={() => window.history.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Go Back
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto p-6">
        <Button 
          variant="ghost" 
          onClick={() => window.history.back()}
          className="mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Info */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center space-x-4">
                  {coin.mediaURI && coin.mediaURI !== 'ipfs://placeholder' ? (
                    <img 
                      src={coin.mediaURI.replace('ipfs://', 'https://ipfs.io/ipfs/')} 
                      alt={coin.name}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                      <span className="text-white font-bold text-xl">
                        {coin.symbol.charAt(0)}
                      </span>
                    </div>
                  )}
                  <div>
                    <CardTitle className="text-2xl">{coin.name}</CardTitle>
                    <p className="text-lg text-muted-foreground">${coin.symbol}</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">{coin.description}</p>
              </CardContent>
            </Card>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="w-4 h-4 text-blue-500" />
                    <div>
                      <p className="text-sm text-muted-foreground">Total Supply</p>
                      <p className="font-semibold">
                        {coin.initialSupply && !isNaN(parseFloat(coin.initialSupply)) 
                          ? parseFloat(coin.initialSupply).toLocaleString() 
                          : '1,000,000'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <Users className="w-4 h-4 text-green-500" />
                    <div>
                      <p className="text-sm text-muted-foreground">Creator Fee</p>
                      <p className="font-semibold">{coin.creatorFeeBps ? (coin.creatorFeeBps / 100).toFixed(1) : '0'}%</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <DollarSign className="w-4 h-4 text-purple-500" />
                    <div>
                      <p className="text-sm text-muted-foreground">Protocol Fee</p>
                      <p className="font-semibold">{coin.protocolFeeBps ? (coin.protocolFeeBps / 100).toFixed(1) : '0'}%</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {coin.name === "Unknown Token" && (
              <Card className="border-orange-200 bg-orange-50">
                <CardContent className="p-4">
                  <div className="flex items-start space-x-2">
                    <div className="w-2 h-2 bg-orange-400 rounded-full mt-2"></div>
                    <div>
                      <p className="text-sm font-medium text-orange-800">Limited Data</p>
                      <p className="text-xs text-orange-600 mt-1">
                        Token information couldn't be loaded due to network rate limits. Contract may still be valid.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
            
            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button 
                  className="w-full" 
                  size="lg"
                  disabled={coin.name === "Unknown Token"}
                >
                  <DollarSign className="w-4 h-4 mr-2" />
                  Trade Token
                </Button>
                <Button variant="outline" className="w-full" onClick={() => {
                  window.open(`https://sepolia-explorer.base.org/address/${coin.contractAddress}`, '_blank');
                }}>
                  <ExternalLink className="w-4 h-4 mr-2" />
                  View on Explorer
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground">Contract Address</p>
                  <p className="font-mono text-xs break-all">{coin.contractAddress}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Creator</p>
                  <p className="font-mono text-xs">{coin.creator}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Created</p>
                  <p className="text-sm">{new Date(coin.createdAt).toLocaleDateString()}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
