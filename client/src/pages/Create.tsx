import { useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import Layout from "@/components/Layout";
import CreateCoinForm from "@/components/CreateCoinForm";
import { type WalletState } from "@/lib/web3";
import { AlertCircle, CheckCircle, Rocket } from "lucide-react";

export default function Create() {
  const [, setLocation] = useLocation();
  const [wallet, setWallet] = useState<WalletState>({
    isConnected: false,
    address: null,
    chainId: null,
    balance: null,
  });

  const handleSuccess = (coinAddress: string) => {
    setLocation(`/coin/${coinAddress}`);
  };

  const isBaseSepolia = wallet.chainId === 84532;
  const hasInsufficientBalance = wallet.balance && parseFloat(wallet.balance) < 0.01;

  return (
    <Layout>
      <div className="max-w-4xl mx-auto p-6">
        {/* Page Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-blue-500 rounded-2xl flex items-center justify-center">
              <Rocket className="w-8 h-8 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold mb-4">Launch Your Creator Coin</h1>
          <p className="text-xl text-gray-500 max-w-2xl mx-auto">
            Deploy your upgradeable ERC20 token with built-in fees and media support. 
            Start building your creator economy today.
          </p>
        </div>

        {/* Wallet Status Alerts */}
        {!wallet.isConnected && (
          <Alert className="mb-8 border-blue-200 bg-blue-50">
            <AlertCircle className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-800">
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
          <Alert className="mb-8 border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              Wallet connected and ready to deploy! You're on Base Sepolia with sufficient balance.
            </AlertDescription>
          </Alert>
        )}

        {/* Form */}
        {wallet.isConnected && isBaseSepolia && !hasInsufficientBalance ? (
          <CreateCoinForm onSuccess={handleSuccess} />
        ) : (
          <Card className="border border-gray-200">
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
      </div>
    </Layout>
  );
}