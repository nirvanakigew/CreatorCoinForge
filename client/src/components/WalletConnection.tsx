import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { web3Service, type WalletState } from "@/lib/web3";
import { Wallet, AlertCircle, CheckCircle, RefreshCw } from "lucide-react";

interface WalletConnectionProps {
  onConnectionChange?: (wallet: WalletState) => void;
}

export default function WalletConnection({ onConnectionChange }: WalletConnectionProps) {
  const [wallet, setWallet] = useState<WalletState>({
    isConnected: false,
    address: null,
    chainId: null,
    balance: null,
  });
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSwitchingNetwork, setIsSwitchingNetwork] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    checkWalletConnection();
    
    // Listen for account changes
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);
    }

    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      }
    };
  }, []);

  useEffect(() => {
    onConnectionChange?.(wallet);
  }, [wallet, onConnectionChange]);

  const checkWalletConnection = async () => {
    try {
      const walletState = await web3Service.checkConnection();
      setWallet(walletState);
    } catch (error) {
      console.error("Error checking wallet connection:", error);
    }
  };

  const handleAccountsChanged = (accounts: string[]) => {
    if (accounts.length === 0) {
      setWallet({
        isConnected: false,
        address: null,
        chainId: null,
        balance: null,
      });
    } else {
      checkWalletConnection();
    }
  };

  const handleChainChanged = () => {
    checkWalletConnection();
  };

  const connectWallet = async () => {
    if (!window.ethereum) {
      toast({
        title: "Wallet Not Found",
        description: "Please install MetaMask or another Web3 wallet.",
        variant: "destructive",
      });
      return;
    }

    setIsConnecting(true);
    try {
      const walletState = await web3Service.connectWallet();
      setWallet(walletState);
      toast({
        title: "Wallet Connected",
        description: `Connected to ${walletState.address?.slice(0, 6)}...${walletState.address?.slice(-4)}`,
      });
    } catch (error: any) {
      console.error("Error connecting wallet:", error);
      toast({
        title: "Connection Failed",
        description: error.message || "Failed to connect wallet",
        variant: "destructive",
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const switchToBaseSepolia = async () => {
    setIsSwitchingNetwork(true);
    try {
      await web3Service.switchToBaseSepolia();
      await checkWalletConnection();
      toast({
        title: "Network Switched",
        description: "Successfully switched to Base Sepolia",
      });
    } catch (error: any) {
      console.error("Error switching network:", error);
      toast({
        title: "Network Switch Failed",
        description: error.message || "Failed to switch network",
        variant: "destructive",
      });
    } finally {
      setIsSwitchingNetwork(false);
    }
  };

  const isBaseSepolia = wallet.chainId === 84532; // Base Sepolia chain ID
  const formatBalance = (balance: string | null) => {
    if (!balance) return "0";
    const num = parseFloat(balance);
    return num.toFixed(4);
  };

  if (!wallet.isConnected) {
    return (
      <Button 
        onClick={connectWallet} 
        disabled={isConnecting}
        className="wallet-connect-button"
        data-testid="button-connect-wallet"
      >
        {isConnecting ? (
          <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
        ) : (
          <Wallet className="w-4 h-4 mr-2" />
        )}
        {isConnecting ? "Connecting..." : "Connect Wallet"}
      </Button>
    );
  }

  return (
    <div className="flex items-center space-x-4">
      {!isBaseSepolia && (
        <Button
          onClick={switchToBaseSepolia}
          disabled={isSwitchingNetwork}
          variant="outline"
          size="sm"
          className="text-destructive border-destructive hover:bg-destructive hover:text-destructive-foreground"
          data-testid="button-switch-network"
        >
          {isSwitchingNetwork ? (
            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <AlertCircle className="w-4 h-4 mr-2" />
          )}
          Switch to Base Sepolia
        </Button>
      )}
      
      <Card className="coin-card">
        <CardContent className="p-4">
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2">
              {isBaseSepolia ? (
                <CheckCircle className="w-4 h-4 text-accent" />
              ) : (
                <AlertCircle className="w-4 h-4 text-destructive" />
              )}
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-medium text-sm" data-testid="text-wallet-address">
                    {wallet.address?.slice(0, 6)}...{wallet.address?.slice(-4)}
                  </span>
                  {isBaseSepolia && (
                    <Badge variant="secondary" className="text-xs">
                      Base Sepolia
                    </Badge>
                  )}
                </div>
                <div className="text-xs text-muted-foreground" data-testid="text-wallet-balance">
                  {formatBalance(wallet.balance)} ETH
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
