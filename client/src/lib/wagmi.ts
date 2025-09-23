import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { base, baseSepolia } from 'wagmi/chains';

const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID;

if (!projectId) {
  console.warn('VITE_WALLETCONNECT_PROJECT_ID is not set. Using fallback configuration.');
}

export const config = getDefaultConfig({
  appName: 'CreatorCoin DApp',
  projectId: projectId || '8b2d0dd39c1cced02ecce163a96a8cb5',
  chains: [baseSepolia],
  ssr: false,
  storage: null, // Disable storage to avoid IndexedDB issues
  syncConnectedChain: true,
});