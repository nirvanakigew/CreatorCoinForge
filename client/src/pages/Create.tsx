import { useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Coins, Zap, Rocket, Info, ExternalLink, AlertCircle, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Layout from "@/components/Layout";
import WalletConnection from "@/components/WalletConnection";
import { contractService } from "@/lib/contracts";
import { type WalletState } from "@/lib/web3";

const currencies = [
  { value: 'ETH', label: 'ETH', description: 'Ethereum' },
  { value: 'BASE', label: 'BASE', description: 'Base Protocol Token' },
];

const marketCaps = [
  { value: 'LOW', label: 'Low Market Cap', description: 'Starting at ~$1K market cap' },
  { value: 'HIGH', label: 'High Market Cap', description: 'Starting at ~$10K market cap' },
];

export default function Create() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [wallet, setWallet] = useState<WalletState>({
    isConnected: false,
    address: null,
    chainId: null,
    balance: null,
  });
  
  const [formData, setFormData] = useState({
    name: '',
    symbol: '',
    description: '',
    imageUri: '',
    twitter: '',
    discord: '',
    website: '',
    currency: 'ETH',
    startingMarketCap: 'LOW',
    creatorFeeBps: 200, // 2%
    initialSupply: '1000000'
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const isBaseSepolia = wallet.chainId === 84532;
  const hasInsufficientBalance = wallet.balance && parseFloat(wallet.balance) < 0.01;

  const handleCreateToken = async () => {
    if (!wallet.isConnected) {
      toast({
        title: "Wallet Required",
        description: "Please connect your wallet to create a token",
        variant: "destructive",
      });
      return;
    }

    if (!formData.name || !formData.symbol) {
      toast({
        title: "Missing Information",
        description: "Please fill in at least the token name and symbol",
        variant: "destructive",
      });
      return;
    }

    if (!isBaseSepolia) {
      toast({
        title: "Wrong Network",
        description: "Please switch to Base Sepolia testnet",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    
    try {
      toast({
        title: "Creating Token...",
        description: "Your creator coin is being deployed to the blockchain",
      });

      // Create the coin contract using the existing contract service
      const coinAddress = await contractService.createCreatorCoin({
        name: formData.name,
        symbol: formData.symbol,
        mediaURI: formData.imageUri || "ipfs://placeholder",
        creatorFeeBps: formData.creatorFeeBps,
        initialSupply: formData.initialSupply,
      });

      toast({
        title: "Token Created Successfully! 🚀",
        description: `${formData.name} (${formData.symbol}) has been deployed to the blockchain!`,
      });

      // Reset form
      setFormData({
        name: '',
        symbol: '',
        description: '',
        imageUri: '',
        twitter: '',
        discord: '',
        website: '',
        currency: 'ETH',
        startingMarketCap: 'LOW',
        creatorFeeBps: 200,
        initialSupply: '1000000'
      });

      // Redirect to the token page
      setTimeout(() => {
        setLocation(`/coin/${coinAddress}`);
      }, 2000);

    } catch (error) {
      console.error('Error creating token:', error);
      toast({
        title: "Creation Failed",
        description: error instanceof Error ? error.message : "Failed to create token. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 py-8">
        <div className="container mx-auto px-4 max-w-4xl">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-3 mb-4">
              <Zap className="h-10 w-10 text-purple-600" />
              <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                Launch Your Creator Coin
              </h1>
            </div>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Deploy your upgradeable ERC20 token with built-in fees and media support. Start building your creator economy today.
            </p>
          </div>

          {/* Wallet Status Alerts */}
          {!wallet.isConnected && (
            <Alert className="mb-8 border-blue-200 bg-blue-50 dark:bg-blue-900/20">
              <AlertCircle className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800 dark:text-blue-200">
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
            <Alert className="mb-8 border-green-200 bg-green-50 dark:bg-green-900/20">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800 dark:text-green-200">
                Wallet connected and ready to deploy! You're on Base Sepolia with sufficient balance.
              </AlertDescription>
            </Alert>
          )}

          {/* Info Card */}
          <Card className="mb-8 border-blue-200 bg-blue-50 dark:bg-blue-900/20">
            <CardContent className="p-6">
              <div className="flex items-start gap-3">
                <Info className="h-5 w-5 text-blue-600 mt-1" />
                <div>
                  <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
                    Powered by Creator Coin Factory
                  </h3>
                  <p className="text-blue-800 dark:text-blue-200 text-sm">
                    Your token will be deployed using our battle-tested factory contracts with built-in bonding curves, 
                    automatic liquidity integration, and creator rewards. No coding required!
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-8">
              <TabsTrigger value="basic" className="flex items-center gap-2" data-testid="tab-basic-token">
                <Coins className="h-4 w-4" />
                Basic Token
              </TabsTrigger>
              <TabsTrigger value="advanced" className="flex items-center gap-2" data-testid="tab-creator-coin">
                <Rocket className="h-4 w-4" />
                Creator Coin
              </TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Create Basic Token</CardTitle>
                  <CardDescription>
                    Deploy a standard ERC-20 token with creator coin mechanics
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Basic Token Form */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="name">Token Name *</Label>
                      <Input
                        id="name"
                        placeholder="My Awesome Token"
                        value={formData.name}
                        onChange={(e) => handleInputChange('name', e.target.value)}
                        data-testid="input-token-name"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="symbol">Token Symbol *</Label>
                      <Input
                        id="symbol"
                        placeholder="MAT"
                        value={formData.symbol}
                        onChange={(e) => handleInputChange('symbol', e.target.value.toUpperCase())}
                        maxLength={6}
                        data-testid="input-token-symbol"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      placeholder="Describe your token and its purpose..."
                      value={formData.description}
                      onChange={(e) => handleInputChange('description', e.target.value)}
                      rows={3}
                      data-testid="input-description"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="imageUri">Token Image URL</Label>
                    <Input
                      id="imageUri"
                      placeholder="https://example.com/token-image.png"
                      value={formData.imageUri}
                      onChange={(e) => handleInputChange('imageUri', e.target.value)}
                      data-testid="input-image-uri"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label>Base Currency</Label>
                      <Select value={formData.currency} onValueChange={(value) => handleInputChange('currency', value)}>
                        <SelectTrigger data-testid="select-currency">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {currencies.map(currency => (
                            <SelectItem key={currency.value} value={currency.value}>
                              <div>
                                <div className="font-medium">{currency.label}</div>
                                <div className="text-xs text-muted-foreground">{currency.description}</div>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Starting Market Cap</Label>
                      <Select value={formData.startingMarketCap} onValueChange={(value) => handleInputChange('startingMarketCap', value)}>
                        <SelectTrigger data-testid="select-market-cap">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {marketCaps.map(cap => (
                            <SelectItem key={cap.value} value={cap.value}>
                              <div>
                                <div className="font-medium">{cap.label}</div>
                                <div className="text-xs text-muted-foreground">{cap.description}</div>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="creatorFee">Creator Fee (%)</Label>
                      <Input
                        id="creatorFee"
                        type="number"
                        step="0.1"
                        min="0"
                        max="10"
                        value={formData.creatorFeeBps / 100}
                        onChange={(e) => handleInputChange('creatorFeeBps', (parseFloat(e.target.value) * 100).toString())}
                        data-testid="input-creator-fee"
                      />
                      <p className="text-xs text-muted-foreground">Fee you earn on transfers</p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="initialSupply">Initial Supply</Label>
                      <Input
                        id="initialSupply"
                        type="number"
                        value={formData.initialSupply}
                        onChange={(e) => handleInputChange('initialSupply', e.target.value)}
                        data-testid="input-initial-supply"
                      />
                      <p className="text-xs text-muted-foreground">Total tokens to mint</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="advanced" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Create Creator Coin</CardTitle>
                  <CardDescription>
                    Deploy a creator coin with enhanced features and social integration
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Advanced Creator Coin Form */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="creator-name">Creator Name *</Label>
                      <Input
                        id="creator-name"
                        placeholder="Creator Name"
                        value={formData.name}
                        onChange={(e) => handleInputChange('name', e.target.value)}
                        data-testid="input-creator-name"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="creator-symbol">Creator Symbol *</Label>
                      <Input
                        id="creator-symbol"
                        placeholder="CREATOR"
                        value={formData.symbol}
                        onChange={(e) => handleInputChange('symbol', e.target.value.toUpperCase())}
                        maxLength={8}
                        data-testid="input-creator-symbol"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="creator-description">Creator Description</Label>
                    <Textarea
                      id="creator-description"
                      placeholder="Tell people about yourself and your creator coin..."
                      value={formData.description}
                      onChange={(e) => handleInputChange('description', e.target.value)}
                      rows={4}
                      data-testid="input-creator-description"
                    />
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-medium">Social Links</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="twitter">Twitter/X</Label>
                        <Input
                          id="twitter"
                          placeholder="@username"
                          value={formData.twitter}
                          onChange={(e) => handleInputChange('twitter', e.target.value)}
                          data-testid="input-twitter"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="discord">Discord</Label>
                        <Input
                          id="discord"
                          placeholder="Discord server invite"
                          value={formData.discord}
                          onChange={(e) => handleInputChange('discord', e.target.value)}
                          data-testid="input-discord"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="website">Website</Label>
                        <Input
                          id="website"
                          placeholder="https://yourwebsite.com"
                          value={formData.website}
                          onChange={(e) => handleInputChange('website', e.target.value)}
                          data-testid="input-website"
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Creator Coin Features */}
              <Card className="border-green-200 bg-green-50 dark:bg-green-900/20">
                <CardContent className="p-6">
                  <h3 className="font-semibold text-green-900 dark:text-green-100 mb-4">
                    Creator Coin Features
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-green-800 dark:text-green-200">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="border-green-300">✓</Badge>
                      Built-in creator fees
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="border-green-300">✓</Badge>
                      Upgradeable contracts
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="border-green-300">✓</Badge>
                      Media support via IPFS
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="border-green-300">✓</Badge>
                      Social integration ready
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Action Buttons */}
          <div className="flex flex-col gap-4 mt-8">
            {!wallet.isConnected ? (
              <div className="text-center">
                <p className="text-muted-foreground mb-4">Connect your wallet to create tokens</p>
                <WalletConnection onConnectionChange={(state) => setWallet(state)} />
              </div>
            ) : (
              <div className="flex gap-4 justify-center">
                <Button 
                  onClick={handleCreateToken}
                  disabled={isLoading || !formData.name || !formData.symbol || !isBaseSepolia || Boolean(hasInsufficientBalance)}
                  size="lg"
                  className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-8"
                  data-testid="button-create-token"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Creating Token...
                    </>
                  ) : (
                    <>
                      <Rocket className="mr-2 h-5 w-5" />
                      Create Token
                    </>
                  )}
                </Button>
                
                <Button variant="outline" size="lg" asChild>
                  <a href="/" className="flex items-center gap-2">
                    <ExternalLink className="h-4 w-4" />
                    View All Coins
                  </a>
                </Button>
              </div>
            )}
          </div>

          {/* Ready to Deploy Card */}
          {(!wallet.isConnected || !isBaseSepolia || hasInsufficientBalance) && (
            <Card className="mt-8 border border-gray-200">
              <CardContent className="p-12 text-center">
                <Rocket className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Ready to Deploy?</h3>
                <p className="text-gray-500 mb-6">
                  Complete the prerequisites above to start creating your creator coin.
                </p>
                {!wallet.isConnected && (
                  <p className="text-sm text-gray-400">
                    Connect your wallet to get started.
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Footer Info */}
          <Card className="mt-8 bg-gray-50 dark:bg-gray-800/50">
            <CardContent className="p-6 text-center">
              <h3 className="font-semibold mb-2">How Creator Coin Factory Works</h3>
              <p className="text-sm text-muted-foreground max-w-3xl mx-auto">
                Your token will be deployed using our factory contract at{' '}
                <code className="bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded text-xs">
                  0x93f05c8B10366DA2ECE8A34eAacAe3493c5295f7
                </code>{' '}
                on Base Sepolia network. The factory automatically creates upgradeable tokens with built-in fees, 
                IPFS media support, and creator rewards distribution.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}