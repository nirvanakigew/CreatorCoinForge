import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Layout from "@/components/Layout";
import { type CreatorCoin } from "@shared/schema";
import { type WalletState } from "@/lib/web3";
import { 
  MoreHorizontal, 
  Share, 
  Copy,
  MessageCircle,
  Activity,
  Users,
  FileText,
  AlertTriangle
} from "lucide-react";

// Placeholder for FollowButton component
const FollowButton = ({ userId }: { userId: string }) => (
  <Button variant="outline" size="sm">
    Follow
  </Button>
);

// Placeholder for ShareButton component
const ShareButton = ({ coinId, coinName, coinSymbol }: { coinId: string, coinName: string, coinSymbol: string }) => (
  <Button variant="outline" size="sm" className="text-gray-500">
    <Share className="w-4 h-4 mr-1" />
    Share
  </Button>
);

// Placeholder for Comments component
const Comments = ({ coinId, userAddress }: { coinId: string, userAddress?: string }) => (
  <div className="space-y-4">
    <div className="flex items-center space-x-3">
      <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center">
        <span className="text-white font-medium">U</span>
      </div>
      <Input placeholder="Add a comment..." />
      <Button>Post</Button>
    </div>
    <div className="text-center py-8">
      <MessageCircle className="w-8 h-8 text-gray-300 mx-auto mb-2" />
      <p className="text-sm text-gray-500">No comments yet</p>
      <p className="text-xs text-gray-400 mt-1">Be the first to add a comment</p>
    </div>
  </div>
);


export default function Trade() {
  const [, params] = useRoute("/coin/:contractAddress");
  const contractAddress = params?.contractAddress;

  const [wallet, setWallet] = useState<WalletState>({
    isConnected: false,
    address: null,
    chainId: null,
    balance: null,
  });

  const { data: coin, isLoading, error } = useQuery<CreatorCoin>({
    queryKey: ['/api/coins/address', contractAddress],
    enabled: !!contractAddress,
  });

  if (!contractAddress || error) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <AlertTriangle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Coin not found</h3>
            <p className="text-gray-500">This creator coin could not be found.</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (isLoading) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2">
              <div className="aspect-square bg-gray-200 rounded-lg animate-pulse mb-6" />
              <div className="space-y-4">
                <div className="h-6 bg-gray-200 rounded animate-pulse" />
                <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4" />
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              <div className="h-64 bg-gray-200 rounded-lg animate-pulse" />
              <div className="h-32 bg-gray-200 rounded-lg animate-pulse" />
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!coin) return null;

  return (
    <Layout>
      <div className="max-w-6xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Creator Header */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center">
                  <span className="text-white font-medium">
                    {coin.name.charAt(0)}
                  </span>
                </div>
                <div>
                  <div className="font-medium text-gray-900">{coin.name}</div>
                  <div className="text-sm text-gray-500">24m</div>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <FollowButton userId={coin.creatorAddress} />
                <ShareButton 
                  coinId={coin.id}
                  coinName={coin.name}
                  coinSymbol={coin.symbol}
                />
                <Button variant="outline" size="sm">
                  <Copy className="w-4 h-4 mr-1" />
                  Copy
                </Button>
                <Button variant="ghost" size="sm">
                  <MoreHorizontal className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Main Image/Content */}
            <div className="aspect-square bg-gradient-to-br from-blue-100 to-purple-100 rounded-lg overflow-hidden mb-6">
              {coin.mediaURI ? (
                <img 
                  src={coin.mediaURI.replace('ipfs://', 'https://ipfs.io/ipfs/')} 
                  alt={coin.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="text-6xl font-bold text-gray-400">
                    {coin.symbol}
                  </span>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center space-x-4 mb-6">
              <Button variant="ghost" size="sm" className="text-gray-500">
                <MessageCircle className="w-4 h-4 mr-1" />
                0
              </Button>
              <Button variant="ghost" size="sm" className="text-gray-500">
                <Share className="w-4 h-4" />
              </Button>
            </div>

            {/* Description */}
            {coin.description && (
              <p className="text-gray-900 mb-6">{coin.description}</p>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Trading Card */}
            <Card className="border border-gray-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="text-sm text-gray-500">Market Cap</div>
                  <Button variant="ghost" size="sm">
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>

                <div className="text-2xl font-bold text-green-600 mb-4">
                  ${(Math.random() * 10000).toFixed(2)}
                </div>

                <div className="flex items-center space-x-2 mb-4">
                  <div className="w-6 h-6 bg-blue-500 rounded-full" />
                  <span className="text-sm text-gray-600">${(Math.random() * 10).toFixed(2)}</span>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-6">
                  <Button className="bg-green-500 hover:bg-green-600 text-white">
                    Buy
                  </Button>
                  <Button variant="outline">
                    Sell
                  </Button>
                </div>

                {/* Trading Interface */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Balance</span>
                    <span>0 ETH</span>
                  </div>

                  <div className="relative">
                    <Input 
                      placeholder="0.0" 
                      className="text-right text-lg font-medium pr-12"
                    />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      <Button variant="ghost" size="sm" className="text-xs">
                        ETH
                      </Button>
                    </div>
                  </div>

                  <div className="flex space-x-2 text-xs">
                    <Button variant="ghost" size="sm">0.001 ETH</Button>
                    <Button variant="ghost" size="sm">0.01 ETH</Button>
                    <Button variant="ghost" size="sm">0.1 ETH</Button>
                    <Button variant="ghost" size="sm">Max</Button>
                  </div>

                  <div className="text-xs text-gray-500 text-center">
                    Add a comment...
                  </div>

                  <div className="text-xs text-red-500 text-center">
                    Insufficient balance
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Tabs */}
            <Tabs defaultValue="comments" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="comments" className="text-xs">
                  <MessageCircle className="w-3 h-3 mr-1" />
                  Comments
                </TabsTrigger>
                <TabsTrigger value="holders" className="text-xs">
                  <Users className="w-3 h-3 mr-1" />
                  Holders 7
                </TabsTrigger>
                <TabsTrigger value="activity" className="text-xs">
                  <Activity className="w-3 h-3 mr-1" />
                  Activity
                </TabsTrigger>
                <TabsTrigger value="details" className="text-xs">
                  <FileText className="w-3 h-3 mr-1" />
                  Details
                </TabsTrigger>
              </TabsList>

              <TabsContent value="comments" className="mt-4">
                <Comments 
                  coinId={coin.id} 
                  userAddress={wallet.address || undefined} 
                />
              </TabsContent>

              <TabsContent value="holders" className="mt-4">
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-green-400 to-blue-500 rounded-full" />
                      <div className="flex-1">
                        <div className="text-sm font-medium">0x{Math.random().toString(16).slice(2, 8)}...</div>
                        <div className="text-xs text-gray-500">{Math.floor(Math.random() * 1000)} tokens</div>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="activity" className="mt-4">
                <div className="text-center py-8">
                  <Activity className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">No activity yet</p>
                </div>
              </TabsContent>

              <TabsContent value="details" className="mt-4">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Contract</span>
                    <span className="font-mono">{contractAddress?.slice(0, 6)}...{contractAddress?.slice(-4)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Symbol</span>
                    <span>{coin.symbol}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Supply</span>
                    <span>{coin.initialSupply}</span>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </Layout>
  );
}