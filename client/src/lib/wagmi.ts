import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { base, baseSepolia } from 'wagmi/chains';

const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID || 'c4f79cc821944d9680842e34466bfb';

export const config = getDefaultConfig({
  appName: import.meta.env.VITE_APP_NAME || 'CreatorCoin Platform',
  projectId,
  chains: [base, baseSepolia],
  ssr: false, // If your dApp uses server side rendering (SSR)
});