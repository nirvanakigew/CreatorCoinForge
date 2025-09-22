import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { contractService } from "@/lib/contracts";
import { ipfsService, type MediaFile } from "@/lib/ipfs";
import { apiRequest } from "@/lib/queryClient";
import { Upload, Rocket, Settings, Image, Video, Music, X } from "lucide-react";

const createCoinSchema = z.object({
  name: z.string().min(1, "Token name is required").max(50, "Name too long"),
  symbol: z.string().min(1, "Symbol is required").max(10, "Symbol too long").regex(/^[A-Z0-9]+$/, "Symbol must be uppercase letters and numbers only"),
  description: z.string().max(500, "Description too long").optional(),
  creatorFeeBps: z.number().min(0, "Fee must be positive").max(1000, "Fee cannot exceed 10%"),
  initialSupply: z.string().min(1, "Initial supply is required"),
  launchPrice: z.string().min(0, "Price must be positive").optional(),
  enableGasless: z.boolean().default(false),
  enableLiquidity: z.boolean().default(false),
  enableFiltering: z.boolean().default(false),
  enableUpgradeable: z.boolean().default(true),
});

type CreateCoinFormData = z.infer<typeof createCoinSchema>;

interface CreateCoinFormProps {
  onSuccess?: (coinAddress: string) => void;
}

export default function CreateCoinForm({ onSuccess }: CreateCoinFormProps) {
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [mediaURI, setMediaURI] = useState("");
  const [estimatedGas, setEstimatedGas] = useState("0.01");
  const [hasInsufficientBalance, setHasInsufficientBalance] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<CreateCoinFormData>({
    resolver: zodResolver(createCoinSchema),
    defaultValues: {
      name: "",
      symbol: "",
      description: "",
      creatorFeeBps: 200, // 2%
      initialSupply: "1000000",
      launchPrice: "0.001",
      enableGasless: false,
      enableLiquidity: false,
      enableFiltering: false,
      enableUpgradeable: true,
    },
  });

  // Check balance when component mounts or estimated gas changes
  useEffect(() => {
    checkUserBalance();
  }, [estimatedGas]);

  const createCoinMutation = useMutation({
    mutationFn: async (data: CreateCoinFormData) => {
      // Upload media to IPFS if files are selected
      let finalMediaURI = mediaURI;
      if (mediaFiles.length > 0 && !mediaURI) {
        setIsUploading(true);
        try {
          const uploadResults = await ipfsService.uploadMultipleFiles(
            mediaFiles.map(f => f.file)
          );
          finalMediaURI = uploadResults[0].uri; // Use first file as primary
        } finally {
          setIsUploading(false);
        }
      }

      // Create the coin contract
      const coinAddress = await contractService.createCreatorCoin({
        name: data.name,
        symbol: data.symbol,
        mediaURI: finalMediaURI,
        creatorFeeBps: data.creatorFeeBps,
        initialSupply: data.initialSupply,
      });

      // Get wallet address for creator
      const { config } = await import('@/lib/wagmi');
      const { address: creatorAddress } = await import('@wagmi/core').then(m => m.getAccount(config));

      // Store coin data in our backend
      await apiRequest("POST", "/api/coins", {
        contractAddress: coinAddress,
        name: data.name,
        symbol: data.symbol,
        description: data.description,
        mediaURI: finalMediaURI,
        creatorAddress: creatorAddress || "0x0000000000000000000000000000000000000000",
        creatorFeeBps: data.creatorFeeBps,
        initialSupply: data.initialSupply,
      });

      return coinAddress;
    },
    onSuccess: (coinAddress) => {
      toast({
        title: "Creator Coin Deployed!",
        description: `Your token has been successfully deployed at ${coinAddress.slice(0, 6)}...${coinAddress.slice(-4)}`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/coins"] });
      form.reset();
      setMediaFiles([]);
      setMediaURI("");
      onSuccess?.(coinAddress);
    },
    onError: (error: any) => {
      toast({
        title: "Deployment Failed",
        description: error.message || "Failed to deploy creator coin",
        variant: "destructive",
      });
    },
  });

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const validFiles: MediaFile[] = [];

    files.forEach(file => {
      const validation = ipfsService.validateFile(file);
      if (validation.valid) {
        validFiles.push(ipfsService.createMediaFile(file));
      } else {
        toast({
          title: "Invalid File",
          description: `${file.name}: ${validation.error}`,
          variant: "destructive",
        });
      }
    });

    setMediaFiles(prev => [...prev, ...validFiles]);
  };

  const removeFile = (index: number) => {
    setMediaFiles(prev => {
      const file = prev[index];
      if (file.preview) {
        URL.revokeObjectURL(file.preview);
      }
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleEstimateGas = async () => {
    const formData = form.getValues();
    try {
      const estimate = await contractService.estimateGasForCoinCreation({
        name: formData.name,
        symbol: formData.symbol,
        mediaURI: mediaURI || "ipfs://placeholder",
        creatorFeeBps: formData.creatorFeeBps,
        initialSupply: formData.initialSupply,
      });
      setEstimatedGas(estimate);
      await checkUserBalance(estimate);
    } catch (error) {
      console.error("Error estimating gas:", error);
    }
  };

  const checkUserBalance = async (gasEstimate?: string) => {
    try {
      const { getAccount, getBalance } = await import('@wagmi/core');
      const { config } = await import('@/lib/wagmi');

      const account = getAccount(config);
      if (!account.address) {
        console.log('No wallet connected for balance check');
        setHasInsufficientBalance(false); // Don't show error if wallet not connected
        return;
      }

      const balance = await getBalance(config, { address: account.address });
      const balanceInEth = parseFloat(balance.formatted);
      const estimatedCostInEth = parseFloat(gasEstimate || estimatedGas);

      console.log('Balance check:', { 
        balanceInEth, 
        estimatedCostInEth, 
        hasEnough: balanceInEth >= estimatedCostInEth,
        walletAddress: account.address
      });

      setHasInsufficientBalance(balanceInEth < estimatedCostInEth);
    } catch (error) {
      console.error('Balance check error:', error);
      // Only show insufficient balance if we're sure there's a balance issue
      // Don't default to true on wallet/network errors
      setHasInsufficientBalance(false);
    }
  };

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'image':
        return <Image className="w-4 h-4" />;
      case 'video':
        return <Video className="w-4 h-4" />;
      case 'audio':
        return <Music className="w-4 h-4" />;
      default:
        return <Upload className="w-4 h-4" />;
    }
  };

  return (
    <Card className="coin-card">
      <CardHeader>
        <CardTitle className="flex items-center">
          <Rocket className="w-5 h-5 mr-2 text-primary" />
          Launch Your Creator Coin
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit((data) => createCoinMutation.mutate(data))} className="space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <div className="space-y-2">
              <Label htmlFor="name">Token Name</Label>
              <Input
                id="name"
                placeholder="My Creator Token"
                {...form.register("name")}
                data-testid="input-token-name"
              />
              {form.formState.errors.name && (
                <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="symbol">Token Symbol</Label>
              <Input
                id="symbol"
                placeholder="MCT"
                {...form.register("symbol")}
                onChange={(e) => {
                  e.target.value = e.target.value.toUpperCase();
                  form.setValue("symbol", e.target.value);
                }}
                data-testid="input-token-symbol"
              />
              {form.formState.errors.symbol && (
                <p className="text-sm text-destructive">{form.formState.errors.symbol.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Describe your creator coin and what holders get..."
              rows={3}
              {...form.register("description")}
              data-testid="input-description"
            />
            {form.formState.errors.description && (
              <p className="text-sm text-destructive">{form.formState.errors.description.message}</p>
            )}
          </div>

          {/* Media Upload */}
          <div className="space-y-2">
            <Label>Media Content</Label>
            <div className="border-2 border-dashed border-border rounded-lg p-6 sm:p-8 text-center hover:border-primary transition-colors">
              <Upload className="w-10 h-10 sm:w-12 sm:h-12 text-muted-foreground mx-auto mb-3 sm:mb-4" />
              <p className="text-sm sm:text-base text-muted-foreground mb-2">Drop your media files here or click to browse</p>
              <p className="text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4">Supports images, videos, and audio files</p>
              <input
                type="file"
                multiple
                accept="image/*,video/*,audio/*"
                onChange={handleFileUpload}
                className="hidden"
                id="file-upload"
                data-testid="input-file-upload"
              />
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => document.getElementById('file-upload')?.click()}
                data-testid="button-choose-files"
              >
                Choose Files
              </Button>
            </div>

            {/* File List */}
            {mediaFiles.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
                {mediaFiles.map((file, index) => (
                  <div key={index} className="relative border border-border rounded-lg p-3">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute -top-2 -right-2 h-6 w-6 p-0 bg-destructive text-destructive-foreground rounded-full"
                      onClick={() => removeFile(index)}
                      data-testid={`button-remove-file-${index}`}
                    >
                      <X className="w-3 h-3" />
                    </Button>
                    <div className="flex items-center space-x-2">
                      {getFileIcon(file.type)}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{file.file.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {(file.file.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                    </div>
                    {file.preview && (
                      <img 
                        src={file.preview} 
                        alt="Preview" 
                        className="w-full h-20 object-cover rounded mt-2"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Configuration */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <div className="space-y-2">
              <Label htmlFor="creatorFeeBps">Creator Fee (%)</Label>
              <Input
                id="creatorFeeBps"
                type="number"
                step="0.1"
                min="0"
                max="10"
                {...form.register("creatorFeeBps", { valueAsNumber: true })}
                data-testid="input-creator-fee"
              />
              <p className="text-xs text-muted-foreground">Fee you earn on transfers</p>
              {form.formState.errors.creatorFeeBps && (
                <p className="text-sm text-destructive">{form.formState.errors.creatorFeeBps.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="initialSupply">Initial Supply</Label>
              <Input
                id="initialSupply"
                type="number"
                {...form.register("initialSupply")}
                data-testid="input-initial-supply"
              />
              <p className="text-xs text-muted-foreground">Total tokens to mint</p>
              {form.formState.errors.initialSupply && (
                <p className="text-sm text-destructive">{form.formState.errors.initialSupply.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="launchPrice">Launch Price (ETH)</Label>
              <Input
                id="launchPrice"
                type="number"
                step="0.001"
                {...form.register("launchPrice")}
                data-testid="input-launch-price"
              />
              <p className="text-xs text-muted-foreground">Initial token price</p>
              {form.formState.errors.launchPrice && (
                <p className="text-sm text-destructive">{form.formState.errors.launchPrice.message}</p>
              )}
            </div>
          </div>

          {/* Advanced Options */}
          <Card className="border border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center">
                <Settings className="w-4 h-4 mr-2 text-muted-foreground" />
                Advanced Options
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="enableGasless"
                  {...form.register("enableGasless")}
                  data-testid="checkbox-enable-gasless"
                />
                <Label htmlFor="enableGasless" className="text-sm">
                  Enable gasless transactions
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="enableLiquidity"
                  {...form.register("enableLiquidity")}
                  data-testid="checkbox-enable-liquidity"
                />
                <Label htmlFor="enableLiquidity" className="text-sm">
                  Auto-create liquidity pool
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="enableFiltering"
                  {...form.register("enableFiltering")}
                  data-testid="checkbox-enable-filtering"
                />
                <Label htmlFor="enableFiltering" className="text-sm">
                  Enable operator filtering
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="enableUpgradeable"
                  {...form.register("enableUpgradeable")}
                  data-testid="checkbox-enable-upgradeable"
                />
                <Label htmlFor="enableUpgradeable" className="text-sm">
                  Upgradeable contract
                </Label>
              </div>
            </CardContent>
          </Card>

          {/* Deployment Cost */}
          <Card className="bg-muted">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">Deployment Cost</h3>
                  <p className="text-sm text-muted-foreground">Gas fees and platform fee</p>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold" data-testid="text-estimated-cost">
                    ~{estimatedGas} ETH
                  </div>
                  <div className="text-sm text-muted-foreground">
                    ${(parseFloat(estimatedGas) * 2700).toFixed(2)} USD
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleEstimateGas}
                    className="mt-1"
                    data-testid="button-estimate-gas"
                  >
                    Update Estimate
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {hasInsufficientBalance && (
            <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
              <p className="text-sm text-destructive font-medium">
                Insufficient ETH balance
              </p>
              <p className="text-xs text-destructive/80 mt-1">
                You need approximately {estimatedGas} ETH to deploy this token
              </p>
            </div>
          )}

          <Button 
            type="submit" 
            className="w-full" 
            disabled={createCoinMutation.isPending || isUploading || hasInsufficientBalance}
            data-testid="button-deploy-coin"
          >
            {createCoinMutation.isPending || isUploading ? (
              <>
                <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent" />
                {isUploading ? "Uploading..." : "Deploying..."}
              </>
            ) : hasInsufficientBalance ? (
              <>
                Insufficient ETH balance
              </>
            ) : (
              <>
                <Rocket className="w-4 h-4 mr-2" />
                Deploy Creator Coin
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}