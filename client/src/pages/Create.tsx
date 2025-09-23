import { useState, useCallback } from "react";
import { useLocation } from "wouter";
import { useWalletClient } from "wagmi";
import { BrowserProvider, JsonRpcSigner } from "ethers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Loader2, Rocket, ChevronDown, AlertCircle, CheckCircle, Wifi, WifiOff, Upload, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Layout from "@/components/Layout";
import WalletConnection from "@/components/WalletConnection";
import { contractService } from "@/lib/contracts";
import { type WalletState } from "@/lib/web3";

export default function Create() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const { data: walletClient } = useWalletClient();
  const [wallet, setWallet] = useState<WalletState>({
    isConnected: false,
    address: null,
    chainId: null,
    balance: null,
  });

  // Helper function to get ethers signer from wagmi wallet client
  const getSigner = async (): Promise<JsonRpcSigner> => {
    if (!walletClient) {
      throw new Error("Wallet not connected");
    }
    
    // Ensure we're on the correct network
    if (walletClient.chain?.id !== 84532) {
      throw new Error("Please switch to Base Sepolia network");
    }
    
    // Use wagmi's walletClient transport to create ethers provider
    // This works with all connector types (WalletConnect, MetaMask, Coinbase, etc.)
    const provider = new BrowserProvider(walletClient.transport as any);
    return provider.getSigner(walletClient.account.address);
  };

  // Memoize the callback to prevent infinite re-renders
  const handleWalletConnectionChange = useCallback((walletState: WalletState) => {
    setWallet(walletState);
  }, []);

  const [formData, setFormData] = useState({
    name: '',
    symbol: '',
    description: '',
    imageUri: '',
    twitter: '',
    discord: '',
    website: '',
    creatorFeeBps: 200, // 2%
    initialSupply: '1000000'
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Mock IPFS upload function - replace with actual implementation
  const uploadImageToIPFS = async (): Promise<string> => {
    if (!selectedFile) {
      return formData.imageUri || '';
    }
    
    // For now, return the preview URL
    // In production, you would upload to IPFS and return the IPFS hash
    return previewUrl;
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File",
        description: "Please select an image file (PNG, JPG, GIF)",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (10MB max)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Image must be less than 10MB",
        variant: "destructive",
      });
      return;
    }

    // Set selected file and create preview URL
    setSelectedFile(file);
    const previewImageUrl = URL.createObjectURL(file);
    setPreviewUrl(previewImageUrl);
    handleInputChange('imageUri', previewImageUrl);

    toast({
      title: "Image Uploaded",
      description: "Your token image has been selected",
    });
  };

  const isBaseSepolia = wallet.chainId === 84532;
  const hasInsufficientBalance = wallet.balance ? parseFloat(wallet.balance) < 0.01 : true;

  const getStatusInfo = () => {
    if (!wallet.isConnected) {
      return { icon: <WifiOff className="w-4 h-4 text-gray-400" />, text: "Connect wallet to continue", color: "text-gray-500" };
    }
    if (!isBaseSepolia) {
      return { icon: <AlertCircle className="w-4 h-4 text-red-500" />, text: "Switch to Base Sepolia", color: "text-red-500" };
    }
    if (hasInsufficientBalance) {
      return { icon: <AlertCircle className="w-4 h-4 text-yellow-500" />, text: "Insufficient ETH balance", color: "text-yellow-500" };
    }
    return { icon: <CheckCircle className="w-4 h-4 text-green-500" />, text: "Ready to deploy", color: "text-green-500" };
  };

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
        description: "Please fill in token name and symbol",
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
        description: "Your creator coin is being deployed",
      });

      // Upload image to IPFS first if one is selected
      const finalMediaURI = await uploadImageToIPFS();
      
      const signer = await getSigner();
      const coinAddress = await contractService.createCreatorCoin({
        name: formData.name,
        symbol: formData.symbol,
        mediaURI: finalMediaURI,
        creatorFeeBps: formData.creatorFeeBps,
        initialSupply: formData.initialSupply,
      }, signer);

      toast({
        title: "Token Created! 🚀",
        description: `${formData.name} (${formData.symbol}) deployed successfully`,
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
        creatorFeeBps: 200,
        initialSupply: '1000000'
      });
      setSelectedFile(null);
      setPreviewUrl('');

      // Redirect to token page
      setTimeout(() => {
        setLocation(`/coin/${coinAddress}`);
      }, 2000);

    } catch (error: any) {
      console.error('Error creating token:', error);

      let errorMessage = "An unexpected error occurred";
      if (error.message) {
        if (error.message.includes("insufficient funds")) {
          errorMessage = "Insufficient ETH balance for gas fees";
        } else if (error.message.includes("user rejected")) {
          errorMessage = "Transaction was rejected";
        } else {
          errorMessage = error.message;
        }
      }

      toast({
        title: "Creation Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const statusInfo = getStatusInfo();

  return (
    <Layout>
      <div className="max-w-2xl mx-auto p-6 mt-8">
        {/* Simple Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Launch Your Creator Coin</h1>
        </div>

        {/* Main Form Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Rocket className="w-5 h-5" />
              Create Token
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Essential Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Token Name *</Label>
                <Input
                  id="name"
                  placeholder="My Creator Token"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  data-testid="input-token-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="symbol">Symbol *</Label>
                <Input
                  id="symbol"
                  placeholder="MCT"
                  value={formData.symbol}
                  onChange={(e) => handleInputChange('symbol', e.target.value.toUpperCase())}
                  maxLength={6}
                  data-testid="input-token-symbol"
                />
              </div>
            </div>

            {/* Image Upload */}
            <div className="space-y-2">
              <Label>Token Image</Label>
              <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary transition-colors">
                <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-muted-foreground mb-2">Drop your image here or click to browse</p>
                <p className="text-xs text-muted-foreground mb-3">Supports PNG, JPG, GIF (max 10MB)</p>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="image-upload"
                  data-testid="input-image-upload"
                />
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm"
                  onClick={() => document.getElementById('image-upload')?.click()}
                  data-testid="button-choose-image"
                >
                  Choose Image
                </Button>
              </div>

              {/* Image Preview */}
              {previewUrl && (
                <div className="relative mt-3">
                  <img 
                    src={previewUrl} 
                    alt="Token preview" 
                    className="w-24 h-24 object-cover rounded-lg mx-auto"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute -top-2 -right-2 h-6 w-6 p-0 bg-destructive text-destructive-foreground rounded-full"
                    onClick={() => {
                      setSelectedFile(null);
                      setPreviewUrl('');
                      handleInputChange('imageUri', '');
                    }}
                    data-testid="button-remove-image"
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="creatorFee">Creator Fee (%)</Label>
                <Input
                  id="creatorFee"
                  type="number"
                  step="0.1"
                  min="0"
                  max="10"
                  value={(formData.creatorFeeBps / 100).toString()}
                  onChange={(e) => {
                    const feePercent = parseFloat(e.target.value || '0');
                    const feeBps = Math.round(Math.max(0, Math.min(10, feePercent)) * 100);
                    setFormData(prev => ({ ...prev, creatorFeeBps: feeBps }));
                  }}
                  data-testid="input-creator-fee"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="initialSupply">Initial Supply</Label>
                <Input
                  id="initialSupply"
                  type="number"
                  value={formData.initialSupply}
                  onChange={(e) => {
                    const supply = e.target.value;
                    if (/^\d*$/.test(supply) && parseInt(supply || '0') > 0) {
                      handleInputChange('initialSupply', supply);
                    }
                  }}
                  data-testid="input-initial-supply"
                />
              </div>
            </div>

            {/* Advanced Options (Collapsible) */}
            <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
              <CollapsibleTrigger className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
                <ChevronDown className={`w-4 h-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
                Advanced Options
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe your token..."
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    rows={3}
                    data-testid="input-description"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="twitter">Twitter</Label>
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
                      placeholder="Discord invite"
                      value={formData.discord}
                      onChange={(e) => handleInputChange('discord', e.target.value)}
                      data-testid="input-discord"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="website">Website</Label>
                    <Input
                      id="website"
                      placeholder="https://yoursite.com"
                      value={formData.website}
                      onChange={(e) => handleInputChange('website', e.target.value)}
                      data-testid="input-website"
                    />
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>

            {/* Status Line */}
            <div className="flex items-center justify-between pt-4 border-t">
              <div className="flex items-center gap-2">
                {statusInfo.icon}
                <span className={`text-sm ${statusInfo.color}`}>{statusInfo.text}</span>
              </div>
              {!wallet.isConnected && (
                <WalletConnection onConnectionChange={handleWalletConnectionChange} />
              )}
            </div>

            {/* Submit Button */}
            <Button 
              onClick={handleCreateToken}
              disabled={isLoading || !formData.name || !formData.symbol || !wallet.isConnected || !isBaseSepolia || hasInsufficientBalance}
              className="w-full"
              size="lg"
              data-testid="button-create-token"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Rocket className="mr-2 h-5 w-5" />
                  Create Token
                </>
              )}
            </Button>

            {/* Subtle Link */}
            <div className="text-center">
              <a href="/" className="text-sm text-muted-foreground hover:text-foreground">
                View existing tokens
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}