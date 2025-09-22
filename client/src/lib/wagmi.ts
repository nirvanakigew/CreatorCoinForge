import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { base, baseSepolia } from 'wagmi/chains';

const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID;

if (!projectId) {
  console.warn('VITE_WALLET_CONNECT_PROJECT_ID is not set. Wallet connection may not work properly.');
}

export const config = getDefaultConfig({
  appName: 'CreatorCoin DApp',
  projectId: projectId || 'fallback-project-id',
  chains: [baseSepolia],
  ssr: false, // If your dApp uses server side rendering (SSR)
});