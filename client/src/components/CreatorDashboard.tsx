import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { type CreatorCoin, type Reward } from "@shared/schema";
import { contractService } from "@/lib/contracts";
import { ipfsService } from "@/lib/ipfs";
import { DollarSign, Coins, Users, TrendingUp, Gift, Plus, ExternalLink } from "lucide-react";

interface CreatorDashboardProps {
  creatorAddress: string;
  onCreateNew?: () => void;
}

interface DashboardStats {
  totalEarned: string;
  totalCoins: number;
  totalHolders: number;
  totalVolume: string;
}

export default function CreatorDashboard({ creatorAddress, onCreateNew }: CreatorDashboardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch creator's coins
  const { data: creatorCoins = [], isLoading: coinsLoading } = useQuery<CreatorCoin[]>({
    queryKey: ['/api/coins/creator', creatorAddress],
    enabled: !!creatorAddress,
  });

  // Fetch creator's rewards
  const { data: rewards = [] } = useQuery<Reward[]>({
    queryKey: ['/api/rewards', creatorAddress],
    enabled: !!creatorAddress,
  });

  // Calculate dashboard stats
  const stats: DashboardStats = {
    totalEarned: rewards.filter(r => r.claimed).reduce((sum, r) => sum + parseFloat(r.amount), 0).toFixed(4),
    totalCoins: creatorCoins.length,
    totalHolders: creatorCoins.reduce((sum, coin) => sum + (coin.holders || 0), 0),
    totalVolume: creatorCoins.reduce((sum, coin) => sum + parseFloat(coin.volume24h || "0"), 0).toFixed(2),
  };

  const claimRewardsMutation = useMutation({
    mutationFn: async (coinAddress: string) => {
      return await contractService.claimRewards(coinAddress);
    },
    onSuccess: (txHash, coinAddress) => {
      toast({
        title: "Rewards Claimed",
        description: `Transaction: ${txHash.slice(0, 6)}...${txHash.slice(-4)}`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/rewards', creatorAddress] });
    },
    onError: (error: any) => {
      toast({
        title: "Claim Failed", 
        description: error.message || "Failed to claim rewards",
        variant: "destructive",
      });
    },
  });

  const formatCurrency = (value: string | number) => {
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (num >= 1000000) return `$${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `$${(num / 1000).toFixed(1)}K`;
    return `$${num.toFixed(0)}`;
  };

  const getUnclaimedRewards = (coinId: string) => {
    return rewards
      .filter(r => r.coinId === coinId && !r.claimed)
      .reduce((sum, r) => sum + parseFloat(r.amount), 0);
  };

  if (coinsLoading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => (
            <Card key={i} className="coin-card">
              <CardContent className="p-6">
                <div className="animate-pulse space-y-3">
                  <div className="h-4 bg-muted rounded w-3/4"></div>
                  <div className="h-8 bg-muted rounded w-1/2"></div>
                  <div className="h-3 bg-muted rounded w-1/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <Card className="coin-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-muted-foreground">Total Earned</h3>
              <DollarSign className="w-4 h-4 text-accent" />
            </div>
            <div className="text-2xl font-bold" data-testid="text-total-earned">
              {stats.totalEarned} ETH
            </div>
            <div className="text-sm text-accent">+12% this month</div>
          </CardContent>
        </Card>

        <Card className="coin-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-muted-foreground">Active Coins</h3>
              <Coins className="w-4 h-4 text-primary" />
            </div>
            <div className="text-2xl font-bold" data-testid="text-total-coins">
              {stats.totalCoins}
            </div>
            <div className="text-sm text-muted-foreground">Deployed coins</div>
          </CardContent>
        </Card>

        <Card className="coin-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-muted-foreground">Total Holders</h3>
              <Users className="w-4 h-4 text-accent" />
            </div>
            <div className="text-2xl font-bold" data-testid="text-total-holders">
              {stats.totalHolders}
            </div>
            <div className="text-sm text-accent">+28 this week</div>
          </CardContent>
        </Card>

        <Card className="coin-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-muted-foreground">Volume</h3>
              <TrendingUp className="w-4 h-4 text-primary" />
            </div>
            <div className="text-2xl font-bold" data-testid="text-total-volume">
              {stats.totalVolume} ETH
            </div>
            <div className="text-sm text-accent">+18% this month</div>
          </CardContent>
        </Card>
      </div>

      {/* My Coins */}
      <Card className="coin-card">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-xl">My Creator Coins</CardTitle>
            <Button 
              onClick={onCreateNew}
              className="bg-primary text-primary-foreground hover:bg-primary"
              data-testid="button-create-new-coin"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create New Coin
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {creatorCoins.length === 0 ? (
            <div className="text-center py-12">
              <Coins className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Creator Coins Yet</h3>
              <p className="text-muted-foreground mb-4">
                Get started by creating your first creator coin
              </p>
              <Button onClick={onCreateNew} data-testid="button-create-first-coin">
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Coin
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {creatorCoins.map((coin) => {
                const unclaimedAmount = getUnclaimedRewards(coin.id);
                const marketCapValue = parseFloat(coin.marketCap || "0");
                
                return (
                  <Card key={coin.id} className="border border-border hover:shadow-lg transition-shadow">
                    <CardContent className="p-4">
                      {/* Coin Header */}
                      <div className="flex items-center space-x-3 mb-4">
                        {coin.mediaURI ? (
                          <img
                            src={ipfsService.getGatewayUrl(coin.mediaURI)}
                            alt={coin.name}
                            className="w-12 h-12 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-primary/20 rounded-lg flex items-center justify-center">
                            <span className="text-lg font-bold text-primary">
                              {coin.symbol.charAt(0)}
                            </span>
                          </div>
                        )}
                        <div>
                          <h4 className="font-semibold" data-testid={`text-coin-name-${coin.id}`}>
                            {coin.name}
                          </h4>
                          <p className="text-sm text-muted-foreground">{coin.symbol}</p>
                        </div>
                      </div>
                      
                      {/* Stats */}
                      <div className="space-y-2 mb-4">
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">Market Cap</span>
                          <span className="text-sm font-medium" data-testid={`text-market-cap-${coin.id}`}>
                            {formatCurrency(marketCapValue)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">Holders</span>
                          <span className="text-sm font-medium" data-testid={`text-holders-${coin.id}`}>
                            {coin.holders || 0}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Unclaimed</span>
                          <div className="flex items-center space-x-2">
                            <span className={`text-sm font-medium ${unclaimedAmount > 0 ? 'text-accent' : ''}`}>
                              {unclaimedAmount.toFixed(4)} ETH
                            </span>
                            {unclaimedAmount > 0 && (
                              <Badge variant="secondary" className="text-xs">
                                Ready
                              </Badge>
                            )}
                          </div>
                        </div>

                        {/* Progress bar for growth */}
                        <div className="pt-2">
                          <div className="flex justify-between text-xs text-muted-foreground mb-1">
                            <span>Growth Progress</span>
                            <span>{coin.holders || 0}/1000</span>
                          </div>
                          <Progress value={((coin.holders || 0) / 1000) * 100} className="h-2" />
                        </div>
                      </div>
                      
                      {/* Actions */}
                      <div className="flex gap-2">
                        <Button 
                          size="sm"
                          className="flex-1 bg-accent text-accent-foreground hover:bg-accent/90"
                          disabled={unclaimedAmount === 0 || claimRewardsMutation.isPending}
                          onClick={() => claimRewardsMutation.mutate(coin.contractAddress)}
                          data-testid={`button-claim-rewards-${coin.id}`}
                        >
                          {claimRewardsMutation.isPending ? (
                            <>
                              <div className="w-3 h-3 mr-1 animate-spin rounded-full border border-current border-t-transparent" />
                              Claiming...
                            </>
                          ) : (
                            <>
                              <Gift className="w-3 h-3 mr-1" />
                              Claim
                            </>
                          )}
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => window.open(`/trade/${coin.contractAddress}`, '_blank')}
                          data-testid={`button-view-coin-${coin.id}`}
                        >
                          <ExternalLink className="w-3 h-3 mr-1" />
                          View
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Performance Chart Placeholder */}
      <Card className="coin-card">
        <CardHeader>
          <CardTitle>Performance Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 bg-muted rounded-lg flex items-center justify-center">
            <div className="text-center">
              <TrendingUp className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground">Performance charts will be displayed here</p>
              <p className="text-sm text-muted-foreground mt-1">
                Integrate with chart library for detailed analytics
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
