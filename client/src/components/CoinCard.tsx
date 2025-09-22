import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { type CreatorCoin } from "@shared/schema";
import { ipfsService } from "@/lib/ipfs";
import { TrendingUp, TrendingDown, Users, Eye, ShoppingCart } from "lucide-react";
import Link from "next/link"; // Assuming Link is from Next.js

interface CoinCardProps {
  coin: CreatorCoin;
  onBuy?: (coin: CreatorCoin) => void;
  onView?: (coin: CreatorCoin) => void;
  className?: string;
}

export default function CoinCard({ coin, onBuy, onView, className = "" }: CoinCardProps) {
  const [imageLoading, setImageLoading] = useState(true);
  const [imageError, setImageError] = useState(false);

  const gatewayUrl = coin.mediaURI ? ipfsService.getGatewayUrl(coin.mediaURI) : null;

  const formatPrice = (price: string | null) => {
    if (!price || price === "0") return "0.0000";
    return parseFloat(price).toFixed(4);
  };

  const formatMarketCap = (marketCap: string | null) => {
    if (!marketCap || marketCap === "0") return "$0";
    const value = parseFloat(marketCap);
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(1)}K`;
    return `$${value.toFixed(0)}`;
  };

  const getCreatorUsername = (address: string) => {
    return `@${address.slice(2, 8)}`;
  };

  const getPriceChange = () => {
    // Simulate price change for demo
    const changes = [12.4, -8.7, 15.2, -3.1, 6.8, 22.1, -5.4];
    return changes[Math.floor(Math.random() * changes.length)];
  };

  const priceChange = getPriceChange();
  const isPositive = priceChange >= 0;

  return (
    <Card className={`coin-card group cursor-pointer hover:scale-[1.02] transition-all duration-200 ${className}`}>
      <CardContent className="p-0">
        {/* Media */}
        <div className="relative h-48 overflow-hidden rounded-t-xl">
          {gatewayUrl && !imageError ? (
            <>
              {imageLoading && (
                <Skeleton className="absolute inset-0 w-full h-full" />
              )}
              <img
                src={gatewayUrl}
                alt={coin.name}
                className={`w-full h-full object-cover transition-opacity duration-300 ${
                  imageLoading ? "opacity-0" : "opacity-100"
                }`}
                onLoad={() => setImageLoading(false)}
                onError={() => {
                  setImageError(true);
                  setImageLoading(false);
                }}
              />
            </>
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-2 bg-primary/30 rounded-full flex items-center justify-center">
                  <span className="text-2xl font-bold text-primary">
                    {coin.symbol.charAt(0)}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{coin.symbol}</p>
              </div>
            </div>
          )}

          {/* Price change badge */}
          <Badge
            className={`absolute top-3 right-3 ${
              isPositive ? "bg-accent text-accent-foreground" : "bg-destructive text-destructive-foreground"
            }`}
          >
            <div className="flex items-center space-x-1">
              {isPositive ? (
                <TrendingUp className="w-3 h-3" />
              ) : (
                <TrendingDown className="w-3 h-3" />
              )}
              <span>{isPositive ? "+" : ""}{priceChange.toFixed(1)}%</span>
            </div>
          </Badge>
        </div>

        <div className="p-6">
          {/* Creator Info */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <Avatar className="w-10 h-10">
                <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                  {coin.creatorAddress.slice(2, 4).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-semibold" data-testid={`text-coin-name-${coin.id}`}>
                  {coin.name}
                </h3>
                <p className="text-sm text-muted-foreground" data-testid={`text-creator-${coin.id}`}>
                  {getCreatorUsername(coin.creatorAddress)}
                </p>
              </div>
            </div>
            <Badge variant="secondary" className="text-xs">
              {coin.symbol}
            </Badge>
          </div>

          {/* Stats */}
          <div className="space-y-3 mb-4">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Market Cap</span>
              <span className="font-medium" data-testid={`text-market-cap-${coin.id}`}>
                {formatMarketCap(coin.marketCap)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Price</span>
              <span className="font-medium" data-testid={`text-price-${coin.id}`}>
                {formatPrice(coin.currentPrice)} ETH
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground flex items-center">
                <Users className="w-3 h-3 mr-1" />
                Holders
              </span>
              <span className="font-medium" data-testid={`text-holders-${coin.id}`}>
                {coin.holders || 0}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <Button
              size="sm"
              className="flex-1 bg-accent text-accent-foreground hover:bg-accent/90"
              onClick={(e) => {
                e.stopPropagation();
                onBuy?.(coin);
              }}
              data-testid={`button-buy-${coin.id}`}
            >
              <ShoppingCart className="w-4 h-4 mr-1" />
              Buy
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="flex-1"
              onClick={(e) => {
                e.stopPropagation();
                onView?.(coin);
              }}
              data-testid={`button-view-${coin.id}`}
            >
              <Eye className="w-4 h-4 mr-1" />
              View
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function CoinCardSkeleton() {
  return (
    <Card className="coin-card">
      <CardContent className="p-0">
        <Skeleton className="h-48 rounded-t-xl" />
        <div className="p-6 space-y-4">
          <div className="flex items-center space-x-3">
            <Skeleton className="w-10 h-10 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-16" />
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-16" />
            </div>
            <div className="flex justify-between">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-3 w-20" />
            </div>
            <div className="flex justify-between">
              <Skeleton className="h-3 w-18" />
              <Skeleton className="h-3 w-12" />
            </div>
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-8 flex-1" />
            <Skeleton className="h-8 flex-1" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}