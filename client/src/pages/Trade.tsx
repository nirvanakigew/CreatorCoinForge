import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
  AlertTriangle,
  Heart,
  Image as ImageIcon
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
  const [tradeMode, setTradeMode] = useState<'buy' | 'sell'>('buy');
  const [amount, setAmount] = useState('');
  const [comment, setComment] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState('ETH');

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
      <div className="min-h-screen bg-gray-50 flex">
        {/* Left Side - Image */}
        <div className="flex-1 bg-white flex items-center justify-center">
          <div className="max-w-lg w-full px-8">
            {coin.mediaURI && coin.mediaURI !== 'ipfs://placeholder' ? (
              <img 
                src={coin.mediaURI.replace('ipfs://', 'https://ipfs.io/ipfs/')} 
                alt={coin.name}
                className="w-full h-auto rounded-lg object-cover"
              />
            ) : (
              <div className="w-full aspect-square bg-gradient-to-br from-yellow-400 to-orange-500 rounded-lg flex items-center justify-center">
                <ImageIcon className="w-24 h-24 text-white opacity-50" />
              </div>
            )}
            
            {/* Action Icons */}
            <div className="flex items-center justify-center space-x-6 mt-4">
              <Button variant="ghost" size="sm" className="text-gray-500">
                <Heart className="w-5 h-5" />
              </Button>
              <Button variant="ghost" size="sm" className="text-gray-500">
                <MessageCircle className="w-5 h-5" />
              </Button>
              <Button variant="ghost" size="sm" className="text-gray-500">
                <Share className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>

        {/* Right Side - Trading Panel */}
        <div className="w-96 bg-white border-l border-gray-200 flex flex-col">
          <div className="p-6 flex-1">
            {/* User Profile */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center">
                  <span className="text-white font-medium text-sm">
                    {coin.name.charAt(0)}
                  </span>
                </div>
                <div>
                  <div className="font-medium text-gray-900">{coin.creatorAddress.slice(0, 6)}...{coin.creatorAddress.slice(-4)}</div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-500">2m</span>
                <Button variant="ghost" size="sm">
                  <MoreHorizontal className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Coin Title */}
            <h1 className="text-xl font-bold text-gray-900 mb-6">{coin.description || coin.name}</h1>

            {/* Metrics Row */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="text-center">
                <div className="text-xs text-gray-500 mb-1">Market Cap</div>
                <div className="text-sm font-medium text-green-600">
                  ↗ $757.53
                </div>
              </div>
              <div className="text-center">
                <div className="text-xs text-gray-500 mb-1">24H Volume</div>
                <div className="text-sm font-medium">
                  💎 $2.30
                </div>
              </div>
              <div className="text-center">
                <div className="text-xs text-gray-500 mb-1">Creator Earnings</div>
                <div className="text-sm font-medium">
                  💰 $0.02
                </div>
              </div>
            </div>

            {/* Buy/Sell Toggle */}
            <div className="flex rounded-lg border border-gray-200 mb-4 p-1">
              <Button 
                variant={tradeMode === 'buy' ? 'default' : 'ghost'}
                className={`flex-1 text-sm ${tradeMode === 'buy' ? 'bg-green-500 hover:bg-green-600 text-white' : 'text-gray-600'}`}
                onClick={() => setTradeMode('buy')}
                data-testid="button-buy"
              >
                Buy
              </Button>
              <Button 
                variant={tradeMode === 'sell' ? 'default' : 'ghost'}
                className={`flex-1 text-sm ${tradeMode === 'sell' ? 'bg-red-500 hover:bg-red-600 text-white' : 'text-gray-600'}`}
                onClick={() => setTradeMode('sell')}
                data-testid="button-sell"
              >
                Sell
              </Button>
            </div>

            {/* Balance */}
            <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
              <span>Balance</span>
              <span>0 ETH</span>
            </div>

            {/* Amount Input */}
            <div className="mb-4">
              <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden">
                <Input 
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.000111" 
                  className="flex-1 border-none text-lg font-medium text-right px-4"
                  data-testid="input-amount"
                />
                <Select value={selectedCurrency} onValueChange={setSelectedCurrency}>
                  <SelectTrigger className="w-20 border-none bg-transparent">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ETH">ETH</SelectItem>
                    <SelectItem value="USDC">USDC</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Quick Amount Buttons */}
            <div className="grid grid-cols-4 gap-2 mb-4">
              <Button 
                variant="outline" 
                size="sm" 
                className="text-xs text-gray-600"
                onClick={() => setAmount('0.001')}
                data-testid="button-quick-0001"
              >
                0.001 ETH
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                className="text-xs text-gray-600"
                onClick={() => setAmount('0.01')}
                data-testid="button-quick-001"
              >
                0.01 ETH
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                className="text-xs text-gray-600"
                onClick={() => setAmount('0.1')}
                data-testid="button-quick-01"
              >
                0.1 ETH
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                className="text-xs text-gray-600"
                onClick={() => setAmount('1.0')}
                data-testid="button-quick-max"
              >
                Max
              </Button>
            </div>

            {/* Comment Input */}
            <div className="mb-6">
              <Input 
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment..."
                className="text-sm text-gray-500"
                data-testid="input-comment"
              />
            </div>

            {/* Buy Button */}
            <Button 
              className="w-full bg-green-500 hover:bg-green-600 text-white font-medium py-3 text-lg"
              data-testid="button-execute-trade"
            >
              {tradeMode === 'buy' ? 'Buy' : 'Sell'}
            </Button>
          </div>

          {/* Bottom Tabs */}
          <div className="border-t border-gray-200">
            <Tabs defaultValue="comments" className="w-full">
              <TabsList className="grid w-full grid-cols-4 bg-transparent border-none rounded-none h-auto">
                <TabsTrigger 
                  value="comments" 
                  className="text-xs py-3 border-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-blue-500 rounded-none"
                  data-testid="tab-comments"
                >
                  Comments
                </TabsTrigger>
                <TabsTrigger 
                  value="holders" 
                  className="text-xs py-3 border-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-blue-500 rounded-none"
                  data-testid="tab-holders"
                >
                  Holders 3
                </TabsTrigger>
                <TabsTrigger 
                  value="activity" 
                  className="text-xs py-3 border-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-blue-500 rounded-none"
                  data-testid="tab-activity"
                >
                  Activity
                </TabsTrigger>
                <TabsTrigger 
                  value="details" 
                  className="text-xs py-3 border-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-blue-500 rounded-none"
                  data-testid="tab-details"
                >
                  Details
                </TabsTrigger>
              </TabsList>

              <div className="p-4">
                <TabsContent value="comments" className="mt-0">
                  <Comments 
                    coinId={coin.id} 
                    userAddress={wallet.address || undefined} 
                  />
                </TabsContent>

                <TabsContent value="holders" className="mt-0">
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

                <TabsContent value="activity" className="mt-0">
                  <div className="text-center py-8">
                    <Activity className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">No activity yet</p>
                  </div>
                </TabsContent>

                <TabsContent value="details" className="mt-0">
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Contract</span>
                      <span className="font-mono text-xs">{contractAddress?.slice(0, 6)}...{contractAddress?.slice(-4)}</span>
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
              </div>
            </Tabs>
          </div>
        </div>
      </div>
    </Layout>
  );
}