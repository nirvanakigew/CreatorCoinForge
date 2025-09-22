# Overview

This is a Zora-style "creator coin" platform built as a full-stack web3 application where creators can launch their own upgradeable ERC20 tokens with integrated media support, fee distribution, and gasless transactions. The platform allows creators to mint tokens backed by artwork, music, or other media, while implementing automated rewards distribution and trading capabilities.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite for development and build tooling
- **Styling**: TailwindCSS with shadcn/ui component library for consistent UI design
- **State Management**: TanStack Query for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Web3 Integration**: ethers.js for blockchain interactions and wallet connectivity
- **Form Handling**: React Hook Form with Zod validation for type-safe forms

## Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Language**: TypeScript with ES modules
- **Storage**: In-memory storage implementation with PostgreSQL schema definitions via Drizzle ORM
- **API Design**: RESTful endpoints for users, creator coins, transactions, and rewards
- **Database Schema**: Structured tables for users, creator coins, transactions, and rewards with proper relationships

## Smart Contract Architecture
- **Proxy Pattern**: UUPS (Universal Upgradeable Proxy Standard) for upgradeable smart contracts
- **Factory Pattern**: CreatorCoinFactory deploys new creator coin instances as upgradeable proxies
- **ERC Standards**: ERC20 tokens with ERC2771 context for gasless meta-transactions
- **Fee Distribution**: Automated split between creator rewards and protocol treasury
- **Media Support**: IPFS/Arweave URI storage for linking offchain media to tokens

## Key Design Decisions

### Upgradeable Contracts
- **Problem**: Token contracts need to evolve while preserving user balances and state
- **Solution**: UUPS proxy pattern allowing contract logic updates without losing data
- **Benefits**: Future-proof tokens, bug fixes, feature additions without migration

### Gasless Transactions
- **Problem**: User onboarding friction due to gas costs
- **Solution**: ERC2771 meta-transactions with trusted forwarder pattern
- **Benefits**: Improved user experience, lower barrier to entry

### Fee Distribution System
- **Problem**: Sustainable monetization for both creators and platform
- **Solution**: Configurable basis point fees with automatic reward accumulation
- **Benefits**: Passive income for creators, platform sustainability

### Factory Deployment Pattern
- **Problem**: Efficient deployment of multiple similar contracts
- **Solution**: Single factory contract deploying minimal proxy instances
- **Benefits**: Reduced gas costs, centralized configuration, registry tracking

# External Dependencies

## Blockchain Infrastructure
- **Networks**: Base Sepolia (testnet), Ethereum Sepolia, Base Mainnet
- **Node Providers**: Alchemy API for Ethereum network access
- **Wallet Integration**: MetaMask and other injected providers via window.ethereum

## Development Tools
- **Hardhat**: Ethereum development environment for contract compilation and deployment
- **OpenZeppelin**: Battle-tested smart contract libraries for upgradeable proxies and access control
- **Drizzle Kit**: Database schema management and migrations

## Media Storage
- **IPFS**: Decentralized file storage for token metadata and media files
- **File Upload**: Frontend file handling with preview generation for images, videos, and audio

## External Services
- **Etherscan/Basescan**: Contract verification and blockchain exploration
- **Web3.Storage/Pinata**: IPFS pinning services for reliable media hosting
- **Uniswap V4/Zora SDK**: Future integration for automated market making and trading pools

## UI/UX Libraries
- **Radix UI**: Accessible component primitives for complex UI interactions
- **Lucide Icons**: Consistent iconography throughout the application
- **TailwindCSS**: Utility-first styling framework with custom design system