import { useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Layout from "@/components/Layout";
import CoinCard from "@/components/CoinCard";
import FollowButton from "@/components/FollowButton";
import { type CreatorCoin } from "@shared/schema";
import { type WalletState } from "@/lib/web3";
import { MoreHorizontal, MessageCircle, Share, Heart, Home as HomeIcon } from "lucide-react";

export default function Home() {
  const [wallet, setWallet] = useState<WalletState>({
    isConnected: false,
    address: null,
    chainId: null,
    balance: null,
  });

  // Fetch trending coins for feed
  const { data: coins = [], isLoading } = useQuery<CreatorCoin[]>({
    queryKey: ['/api/coins'],
  });

  const handleCoinView = (coin: CreatorCoin) => {
    window.location.href = `/coin/${coin.contractAddress}`;
  };

  return (
    <Layout>
      <div className="max-w-2xl mx-auto">
        {/* Feed Content */}
        <div className="space-y-6 p-6">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} className="border-0 shadow-none">
                <CardContent className="p-6">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-8 h-8 bg-gray-200 rounded-full animate-pulse" />
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 rounded animate-pulse mb-1" />
                      <div className="h-3 bg-gray-200 rounded animate-pulse w-20" />
                    </div>
                  </div>
                  <div className="aspect-square bg-gray-200 rounded-lg animate-pulse mb-4" />
                  <div className="space-y-2">
                    <div className="h-4 bg-gray-200 rounded animate-pulse" />
                    <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4" />
                  </div>
                </CardContent>
              </Card>
            ))
          ) : coins.length > 0 ? (
            coins.map((coin) => (
              <Card key={coin.id} className="border-0 shadow-none hover:bg-gray-50 transition-colors">
                <CardContent className="p-6">
                  {/* Post Header */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center">
                        <span className="text-white text-sm font-medium">
                          {coin.name.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">{coin.name}</div>
                        <div className="text-sm text-gray-500">16m</div>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm">
                      <MoreHorizontal className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Post Content */}
                  <div className="mb-4">
                    {coin.mediaURI && (
                      <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden mb-3">
                        <img 
                          src={coin.mediaURI.replace('ipfs://', 'https://ipfs.io/ipfs/')} 
                          alt={coin.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          NEW
                        </span>
                        <span className="text-sm text-gray-500">{coin.symbol}</span>
                      </div>
                      {coin.description && (
                        <p className="text-gray-900">{coin.description}</p>
                      )}
                      <p className="text-sm text-gray-500">Add a comment...</p>
                    </div>
                  </div>

                  {/* Post Actions */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <Button variant="ghost" size="sm" className="text-gray-500 hover:text-gray-900">
                        <MessageCircle className="w-4 h-4 mr-1" />
                        0
                      </Button>
                      <Button variant="ghost" size="sm" className="text-gray-500 hover:text-gray-900">
                        <Share className="w-4 h-4" />
                      </Button>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="text-sm font-medium text-green-600">
                        ${parseFloat(coin.marketCap || "0").toFixed(2)}
                      </div>
                      <Button 
                        size="sm" 
                        className="bg-green-500 hover:bg-green-600 text-white"
                        onClick={() => handleCoinView(coin)}
                      >
                        Buy
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <HomeIcon className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Welcome to CreatorCoin</h3>
              <p className="text-gray-500 mb-6">Start by exploring creator coins or create your own!</p>
              <div className="flex space-x-4 justify-center">
                <Link href="/explore">
                  <Button variant="outline">Explore</Button>
                </Link>
                <Link href="/create">
                  <Button>Create Coin</Button>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Suggested Follows Sidebar */}
        <div className="fixed right-6 top-20 w-80 bg-white rounded-lg border border-gray-100 p-6 hidden xl:block">
          <h3 className="font-medium text-gray-900 mb-4">Suggested follows</h3>
          <div className="space-y-3">
            {coins.slice(0, 3).map((coin, i) => (
              <div key={coin.id} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-medium">
                      {coin.name.charAt(0)}
                    </span>
                  </div>
                  <span className="font-medium text-gray-900">{coin.name}</span>
                </div>
                <FollowButton userId={coin.creatorAddress} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}