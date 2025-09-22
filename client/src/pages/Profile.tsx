
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { User, Settings, Coins, Activity, Users, Calendar, TrendingUp } from "lucide-react";
import { useAccount } from 'wagmi';
import { socialService } from '@/lib/social';
import CoinCard from '@/components/CoinCard';

interface CreatorCoin {
  id: string;
  name: string;
  symbol: string;
  contractAddress: string;
  description?: string;
  mediaURI?: string;
  currentPrice?: string;
  marketCap?: string;
  holders: number;
  createdAt: string;
}

export default function Profile() {
  const { address } = useAccount();
  const [activeTab, setActiveTab] = useState('overview');

  // Fetch user profile
  const { data: userProfile } = useQuery({
    queryKey: ['user-profile', address],
    queryFn: () => socialService.getUserProfile(address || ''),
    enabled: !!address,
  });

  // Fetch user's created coins
  const { data: createdCoins } = useQuery({
    queryKey: ['creator-coins', address],
    queryFn: async () => {
      const response = await fetch(`/api/coins/creator/${address}`);
      if (!response.ok) throw new Error('Failed to fetch created coins');
      return response.json();
    },
    enabled: !!address,
  });

  // Fetch user's notifications for activity
  const { data: notifications } = useQuery({
    queryKey: ['notifications', address],
    queryFn: async () => {
      const response = await fetch(`/api/notifications/${address}`);
      if (!response.ok) throw new Error('Failed to fetch notifications');
      return response.json();
    },
    enabled: !!address,
  });

  if (!address) {
    return (
      <Layout>
        <div className="p-6">
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Connect Your Wallet</h3>
            <p className="text-gray-500">Please connect your wallet to view your profile.</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Profile Header */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-4">
                <Avatar className="w-20 h-20">
                  <AvatarImage src={userProfile?.profileImageUrl} />
                  <AvatarFallback>
                    {userProfile?.username?.[0] || address?.slice(2, 4).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h1 className="text-2xl font-bold">
                    {userProfile?.username || `User ${address?.slice(-4)}`}
                  </h1>
                  <p className="text-gray-500 font-mono text-sm">
                    {address?.slice(0, 6)}...{address?.slice(-4)}
                  </p>
                  <p className="text-gray-600 mt-1">
                    {userProfile?.bio || 'Creator coin enthusiast'}
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm">
                <Settings className="w-4 h-4 mr-2" />
                Edit Profile
              </Button>
            </div>

            {/* Stats */}
            <div className="flex items-center space-x-6 mt-6">
              <div className="text-center">
                <div className="text-2xl font-bold">{createdCoins?.length || 0}</div>
                <div className="text-sm text-gray-500">Coins Created</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">{userProfile?.followersCount || 0}</div>
                <div className="text-sm text-gray-500">Followers</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">{userProfile?.followingCount || 0}</div>
                <div className="text-sm text-gray-500">Following</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Profile Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">
              <TrendingUp className="w-4 h-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="coins">
              <Coins className="w-4 h-4 mr-2" />
              Created Coins
            </TabsTrigger>
            <TabsTrigger value="activity">
              <Activity className="w-4 h-4 mr-2" />
              Activity
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Recent Activity Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center">
                    <Activity className="w-4 h-4 mr-2" />
                    Recent Activity
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {notifications?.slice(0, 5).map((notification: any) => (
                    <div key={notification.id} className="flex items-center space-x-3 py-2">
                      <div className={`w-2 h-2 rounded-full ${notification.read ? 'bg-gray-300' : 'bg-blue-500'}`} />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{notification.title}</p>
                        <p className="text-xs text-gray-500">{notification.message}</p>
                      </div>
                      <div className="text-xs text-gray-400">
                        {new Date(notification.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  )) || (
                    <p className="text-gray-500 text-sm">No recent activity</p>
                  )}
                </CardContent>
              </Card>

              {/* Top Performing Coin */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center">
                    <TrendingUp className="w-4 h-4 mr-2" />
                    Top Performing Coin
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {createdCoins?.[0] ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{createdCoins[0].name}</p>
                          <p className="text-sm text-gray-500">{createdCoins[0].symbol}</p>
                        </div>
                        <Badge variant="secondary">{createdCoins[0].holders} holders</Badge>
                      </div>
                      <div className="text-sm text-gray-600">
                        {createdCoins[0].description || 'No description available'}
                      </div>
                    </div>
                  ) : (
                    <p className="text-gray-500 text-sm">No coins created yet</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="coins" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Your Created Coins</h2>
              <Badge variant="secondary">{createdCoins?.length || 0} coins</Badge>
            </div>
            
            {createdCoins?.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {createdCoins.map((coin: CreatorCoin) => (
                  <CoinCard key={coin.id} coin={coin} />
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Coins className="w-12 h-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No coins created yet</h3>
                  <p className="text-gray-500 text-center mb-4">
                    Start by creating your first creator coin to build your community.
                  </p>
                  <Button>
                    <Coins className="w-4 h-4 mr-2" />
                    Create Your First Coin
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="activity" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Activity Feed</h2>
              <Button variant="outline" size="sm">Mark all as read</Button>
            </div>

            {notifications?.length > 0 ? (
              <div className="space-y-3">
                {notifications.map((notification: any) => (
                  <Card key={notification.id} className={`${!notification.read ? 'border-blue-200 bg-blue-50/30' : ''}`}>
                    <CardContent className="py-4">
                      <div className="flex items-start space-x-3">
                        <div className={`w-2 h-2 rounded-full mt-2 ${notification.read ? 'bg-gray-300' : 'bg-blue-500'}`} />
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <h4 className="font-medium">{notification.title}</h4>
                            <span className="text-xs text-gray-500">
                              {new Date(notification.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                          <Badge variant="outline" className="mt-2 text-xs">
                            {notification.type}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Activity className="w-12 h-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No activity yet</h3>
                  <p className="text-gray-500 text-center">
                    Your activity feed will show interactions, follows, and updates here.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
