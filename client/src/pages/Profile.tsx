
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, Copy, Heart, Share } from "lucide-react";
import { useAccount } from 'wagmi';
import { socialService } from '@/lib/social';
import { Link } from 'wouter';

interface CreatorCoin {
  id: string;
  name: string;
  symbol: string;
  contractAddress: string;
  description: string | null;
  mediaURI: string | null;
  creatorAddress: string;
  creatorFeeBps: number;
  initialSupply: string | null;
  currentPrice: string | null;
  marketCap: string | null;
  volume24h: string | null;
  holders: number;
  isActive: boolean;
  createdAt: string;
}

// Helper function to generate Dicebear avatar
const generateDicebearAvatar = (seed: string) => {
  return `https://api.dicebear.com/7.x/personas/svg?seed=${seed}&backgroundColor=b6e3f4,c0aede,d1d4f9&radius=50`;
};

// Helper function to calculate total market cap from user's coins
const calculateTotalMarketCap = (coins: CreatorCoin[]) => {
  if (!coins || coins.length === 0) return 0;
  return coins.reduce((total, coin) => {
    const marketCap = parseFloat(coin.marketCap || '0');
    return total + marketCap;
  }, 0);
};

export default function Profile() {
  const { address } = useAccount();

  // Fetch user profile
  const { data: userProfile } = useQuery({
    queryKey: ['user-profile', address],
    queryFn: () => socialService.getUserProfile(address || ''),
    enabled: !!address,
  });

  // Fetch user's created coins
  const { data: createdCoins = [], isLoading: coinsLoading, error: coinsError } = useQuery<CreatorCoin[]>({
    queryKey: ['creator-coins', address],
    queryFn: async () => {
      const response = await fetch(`/api/coins/creator/${address}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch coins: ${response.status}`);
      }
      return response.json();
    },
    enabled: !!address,
  });

  // Calculate totals
  const totalMarketCap = calculateTotalMarketCap(createdCoins);

  if (!address) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-xl font-medium text-gray-900 mb-2">Connect Your Wallet</h3>
            <p className="text-gray-500">Please connect your wallet to view your profile.</p>
          </div>
        </div>
      </Layout>
    );
  }

  const displayName = userProfile?.username || address?.slice(-6);
  const avatarUrl = userProfile?.avatar || generateDicebearAvatar(address);
  const bio = userProfile?.bio;
  const shortAddress = `${address?.slice(0, 6)}...${address?.slice(-4)}`;

  return (
    <Layout>
      <div className="min-h-screen bg-white">
        <div className="max-w-2xl mx-auto px-6 py-8">
          {/* Profile Header */}
          <div className="text-center mb-8">
            <Avatar className="w-24 h-24 mx-auto mb-4">
              <AvatarImage src={avatarUrl} alt={displayName} />
              <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-500 text-white text-2xl">
                {displayName?.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            
            <h1 className="text-2xl font-bold text-gray-900 mb-2" data-testid="text-username">
              {displayName}
            </h1>
            
            <p className="text-sm text-gray-500 font-mono mb-4">
              {shortAddress}
            </p>
            
            {bio && (
              <p className="text-gray-700 mb-6 max-w-md mx-auto">
                {bio}
              </p>
            )}
            
            {/* Stats Row */}
            <div className="flex justify-center space-x-8 mb-6">
              <div className="text-center">
                <div className="text-xl font-bold text-gray-900">{createdCoins.length}</div>
                <div className="text-sm text-gray-500">Coins Created</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-gray-900">{createdCoins.reduce((total, coin) => total + coin.holders, 0)}</div>
                <div className="text-sm text-gray-500">Total Holders</div>
              </div>
            </div>
            
            {/* Market Cap */}
            {totalMarketCap > 0 && (
              <div className="text-center mb-6">
                <div className="text-sm text-gray-500 mb-1">Market cap</div>
                <div className="text-lg font-semibold text-green-600">
                  ${totalMarketCap.toLocaleString()}
                </div>
              </div>
            )}
            
            {/* Action Buttons */}
            <div className="flex justify-center space-x-4">
              <Button 
                className="bg-blue-600 hover:bg-blue-700 text-white"
                data-testid="button-follow"
              >
                Follow
              </Button>
              <Button 
                variant="outline"
                size="icon"
                data-testid="button-copy"
              >
                <Copy className="w-4 h-4" />
              </Button>
              <Button 
                variant="outline"
                size="icon"
                data-testid="button-share"
              >
                <Share className="w-4 h-4" />
              </Button>
            </div>
          </div>
          
          {/* Error State */}
          {coinsError && (
            <div className="text-center py-8">
              <div className="text-red-500 mb-2">
                Failed to load coins
              </div>
              <p className="text-gray-500 text-sm">
                {coinsError instanceof Error ? coinsError.message : 'An error occurred'}
              </p>
            </div>
          )}
          
          {/* Loading State */}
          {coinsLoading && (
            <div className="text-center py-8">
              <div className="animate-pulse">
                <div className="grid grid-cols-2 gap-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="aspect-square bg-gray-200 rounded-lg"></div>
                  ))}
                </div>
              </div>
            </div>
          )}
          
          {/* Created Coins Grid */}
          {!coinsLoading && !coinsError && createdCoins.length > 0 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {createdCoins.map((coin) => (
                  <Link 
                    key={coin.id} 
                    href={`/coin/${coin.contractAddress}`}
                    className="block"
                    data-testid={`card-coin-${coin.id}`}
                  >
                    <div className="relative aspect-square bg-gray-100 rounded-lg overflow-hidden group hover:scale-[1.02] transition-transform cursor-pointer">
                      {coin.mediaURI && coin.mediaURI !== 'ipfs://placeholder' ? (
                        <img
                          src={coin.mediaURI.replace('ipfs://', 'https://ipfs.io/ipfs/')}
                          alt={coin.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
                          <span className="text-white font-bold text-2xl">
                            {coin.symbol.charAt(0)}
                          </span>
                        </div>
                      )}
                      
                      {/* Overlay with price and interactions */}
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-opacity" />
                      <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/60 to-transparent">
                        <div className="text-white text-sm font-medium mb-1">
                          {coin.marketCap ? `$${parseFloat(coin.marketCap).toLocaleString()}` : '$0'}
                        </div>
                        <div className="flex items-center justify-between text-white text-xs">
                          <span>{coin.holders} holders</span>
                          <div className="flex space-x-2">
                            <Heart className="w-3 h-3" />
                            <Share className="w-3 h-3" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
          
          {/* Empty State */}
          {!coinsLoading && !coinsError && createdCoins.length === 0 && (
            <div className="text-center py-12">
              <div className="text-gray-400 mb-4">
                <User className="w-16 h-16 mx-auto" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No coins created yet</h3>
              <p className="text-gray-500 mb-6">
                Start by creating your first creator coin to build your community.
              </p>
              <Link href="/create">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                  Create Your First Coin
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
