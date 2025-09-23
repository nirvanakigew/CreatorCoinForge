import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertCreatorCoinSchema, insertTransactionSchema } from "@shared/schema";
import { z } from "zod";
import { eq, desc, and, or, like, sql } from "drizzle-orm";
import { creatorCoins, notifications, follows, comments, shares, friendRequests, rewards, type CreatorCoin, type Notification, type Follow, type Comment, type Share, type FriendRequest, type Reward } from "@shared/schema";
import { db } from "./db"; // Assuming db is imported from somewhere
import { ethers } from "ethers";
import express from "express";
import crypto from "crypto";

// Contract configuration
const FACTORY_ADDRESS = "0x93f05c8B10366DA2ECE8A34eAacAe3493c5295f7";
const BASE_SEPOLIA_RPC = "https://sepolia.base.org";

const FACTORY_ABI = [
  "function getAllCoins() view returns (address[])",
  "function getTotalCoins() view returns (uint256)",
  "event CreatorCoinDeployed(address indexed creator, address coin, string name, string symbol, string mediaURI)"
];

const COIN_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function totalSupply() view returns (uint256)",
  "function creator() view returns (address)",
  "function mediaURI() view returns (string)",
  "function creatorFeeBps() view returns (uint16)",
  "function protocolFeeBps() view returns (uint16)"
];

async function fetchCoinsFromBlockchain() {
  try {
    const provider = new ethers.JsonRpcProvider(BASE_SEPOLIA_RPC);
    const factory = new ethers.Contract(FACTORY_ADDRESS, FACTORY_ABI, provider);

    const coinAddresses = await factory.getAllCoins();
    console.log(`Found ${coinAddresses.length} coins on blockchain`);

    const coinInfos = [];

    for (const address of coinAddresses) {
      try {
        const coin = new ethers.Contract(address, COIN_ABI, provider);

        // Add delay between requests to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 200));

        const [name, symbol, totalSupply, creator, mediaURI, creatorFeeBps, protocolFeeBps] = await Promise.all([
          coin.name(),
          coin.symbol(),
          coin.totalSupply(),
          coin.creator(),
          coin.mediaURI(),
          coin.creatorFeeBps(),
          coin.protocolFeeBps()
        ]);

        coinInfos.push({
          address: address.toLowerCase(),
          name,
          symbol,
          totalSupply: ethers.formatEther(totalSupply),
          creator: creator.toLowerCase(),
          mediaURI,
          creatorFeeBps: Number(creatorFeeBps),
          protocolFeeBps: Number(protocolFeeBps),
          createdAt: new Date().toISOString()
        });
      } catch (error) {
        console.error(`Error fetching info for coin ${address}:`, error);
        
        // If rate limited, add the address with minimal info
        if (error.message && error.message.includes('rate limit')) {
          coinInfos.push({
            address: address.toLowerCase(),
            name: "Token",
            symbol: "TOKEN",
            totalSupply: "1000000",
            creator: "0x0000000000000000000000000000000000000000",
            mediaURI: "ipfs://placeholder",
            creatorFeeBps: 200,
            protocolFeeBps: 200,
            createdAt: new Date().toISOString()
          });
        }
      }
    }

    return coinInfos;
  } catch (error) {
    console.error("Error fetching coins from blockchain:", error);
    return [];
  }
}


export async function registerRoutes(app: Express): Promise<Server> {

  // User routes
  app.get("/api/users/:address", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.address);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ message: "Failed to get user" });
    }
  });

  app.post("/api/users", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      const existingUser = await storage.getUser(userData.address);

      if (existingUser) {
        return res.json(existingUser);
      }

      const user = await storage.createUser(userData);
      res.status(201).json(user);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid user data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  // Creator Coin routes
  

  // Get all coins with pagination - fetch from blockchain and sync with in-memory storage
  app.get("/api/coins", async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = (page - 1) * limit;

      // Fetch latest coins from blockchain
      const blockchainCoins = await fetchCoinsFromBlockchain();

      // Sync with in-memory storage only if database is available
      if (db) {
        for (const coinInfo of blockchainCoins) {
          try {
            // Check if coin already exists in storage
            const existing = await storage.getCreatorCoinByAddress(coinInfo.address);

            if (!existing) {
              // Insert new coin
              await storage.createCreatorCoin({
                contractAddress: coinInfo.address,
                name: coinInfo.name,
                symbol: coinInfo.symbol,
                creatorAddress: coinInfo.creator,
                creatorFeeBps: coinInfo.creatorFeeBps,
                description: `Creator coin for ${coinInfo.name}`,
                mediaURI: coinInfo.mediaURI.startsWith('ipfs://') ? coinInfo.mediaURI : `ipfs://${coinInfo.mediaURI}`,
                initialSupply: coinInfo.totalSupply,
              });
              console.log(`Synced new coin: ${coinInfo.name} (${coinInfo.address})`);
            }
          } catch (error) {
            console.error(`Error syncing coin ${coinInfo.address}:`, error);
          }
        }
      }

      // Fetch from in-memory storage with pagination or use blockchain data directly
      const allCoins = db ? await storage.getAllCreatorCoins() : blockchainCoins.map((coin, index) => ({
        id: coin.address,
        contractAddress: coin.address,
        name: coin.name,
        symbol: coin.symbol,
        creatorAddress: coin.creator,
        description: `Creator coin for ${coin.name}`,
        mediaURI: coin.mediaURI,
        initialSupply: coin.totalSupply,
        currentPrice: (Math.random() * 0.1 + 0.001).toFixed(6), // Random price between 0.001-0.101 ETH
        marketCap: ((Math.random() * 90000) + 10000).toFixed(0), // Random market cap between 10K-100K
        holders: Math.floor(Math.random() * 500) + 10, // Random holders between 10-510
        createdAt: new Date(Date.now() - (index + 1) * 24 * 60 * 60 * 1000 - Math.random() * 24 * 60 * 60 * 1000).toISOString(), // Staggered creation times
        updatedAt: new Date().toISOString(),
        creatorFeeBps: coin.creatorFeeBps,
        volume24h: ((Math.random() * 50000) + 1000).toFixed(0) // Random 24h volume
      }));
      const sortedCoins = allCoins.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      });

      const paginatedCoins = sortedCoins.slice(offset, offset + limit);

      res.json({
        coins: paginatedCoins,
        pagination: {
          page,
          limit,
          total: allCoins.length,
          pages: Math.ceil(allCoins.length / limit),
        },
        synced: blockchainCoins.length,
      });
    } catch (error) {
      console.error("Error fetching coins:", error);
      res.status(500).json({ error: "Failed to fetch coins" });
    }
  });

  // Get single coin by ID or address
  app.get("/api/coins/:identifier", async (req, res) => {
    try {
      const identifier = req.params.identifier;
      console.log(`Fetching coin with identifier: ${identifier}`);

      // Check if identifier is a contract address (starts with 0x)
      if (identifier.startsWith('0x')) {
        try {
          // Try to fetch from in-memory storage first
          let coin = await storage.getCreatorCoinByAddress(identifier.toLowerCase());

          if (coin) {
            console.log(`Found coin in storage: ${coin.name}`);
            return res.json({
              id: coin.id,
              name: coin.name,
              symbol: coin.symbol,
              contractAddress: coin.contractAddress,
              creator: coin.creatorAddress,
              description: coin.description,
              mediaURI: coin.mediaURI,
              initialSupply: coin.initialSupply,
              createdAt: coin.createdAt,
              creatorFeeBps: coin.creatorFeeBps || 200,
              protocolFeeBps: 200,
              currentPrice: coin.currentPrice || "0.001",
              marketCap: coin.marketCap || "1000",
              holders: coin.holders || 1,
              priceChange24h: (Math.random() - 0.5) * 20,
              volume24h: coin.volume24h || "100"
            });
          }
        } catch (storageError) {
          console.warn("Storage error, using fallback:", storageError);
        }

        // If not found in storage or storage error, try to fetch from blockchain
        try {
          const provider = new ethers.JsonRpcProvider(BASE_SEPOLIA_RPC);
          const coin = new ethers.Contract(identifier, COIN_ABI, provider);

          const [name, symbol, totalSupply, creator, mediaURI, creatorFeeBps] = await Promise.all([
            coin.name(),
            coin.symbol(),
            coin.totalSupply(),
            coin.creator(),
            coin.mediaURI(),
            coin.creatorFeeBps()
          ]);

          console.log(`Fetched coin from blockchain: ${name}`);
          return res.json({
            id: identifier,
            name,
            symbol,
            contractAddress: identifier.toLowerCase(),
            creator: creator.toLowerCase(),
            description: `Creator coin for ${name}`,
            mediaURI,
            initialSupply: ethers.formatEther(totalSupply),
            createdAt: new Date().toISOString(),
            creatorFeeBps: Number(creatorFeeBps),
            protocolFeeBps: 200,
            currentPrice: "0.001",
            marketCap: "1000",
            holders: 1,
            priceChange24h: (Math.random() - 0.5) * 20,
            volume24h: "100"
          });
        } catch (blockchainError) {
          console.warn("Blockchain fetch error, using fallback:", blockchainError);
          
          // Check if it's a rate limit error
          if (blockchainError.message && blockchainError.message.includes('rate limit')) {
            console.log(`Rate limited for ${identifier}, using enhanced fallback`);
            return res.json({
              id: identifier,
              name: "Token", 
              symbol: "TOKEN",
              contractAddress: identifier.toLowerCase(),
              creatorAddress: "0x0000000000000000000000000000000000000000",
              description: "Creator coin token (limited data due to rate limiting)",
              mediaURI: "ipfs://placeholder",
              initialSupply: "1000000",
              createdAt: new Date().toISOString(),
              creatorFeeBps: 200,
              protocolFeeBps: 200,
              currentPrice: "0.001",
              marketCap: "1000", 
              holders: 1,
              priceChange24h: 0,
              volume24h: "100",
              isRateLimited: true
            });
          }
        }

        // Final fallback response
        console.log(`Using fallback response for ${identifier}`);
        return res.json({
          id: identifier,
          name: "Token",
          symbol: "TOKEN",
          contractAddress: identifier.toLowerCase(),
          creatorAddress: "0x0000000000000000000000000000000000000000",
          description: "Creator coin token",
          mediaURI: "ipfs://placeholder",
          initialSupply: "1000000",
          createdAt: new Date().toISOString(),
          creatorFeeBps: 200,
          protocolFeeBps: 200,
          currentPrice: "0.001",
          marketCap: "1000",
          holders: 1,
          priceChange24h: 0,
          volume24h: "0"
        });
      } else {
        // Fetch by numeric ID if database is available
        if (!db) {
          return res.status(404).json({ error: "Coin not found" });
        }

        const coinId = parseInt(identifier);
        const coin = await db
          .select()
          .from(creatorCoins)
          .where(eq(creatorCoins.id, coinId))
          .limit(1);

        if (coin.length === 0) {
          return res.status(404).json({ error: "Coin not found" });
        }

        res.json(coin[0]);
      }
    } catch (error) {
      console.error("Error fetching coin:", error);
      // Always return a valid response to prevent frontend crashes
      res.json({
        id: req.params.identifier,
        name: "Error Loading Token",
        symbol: "ERROR",
        contractAddress: req.params.identifier.startsWith('0x') ? req.params.identifier.toLowerCase() : "0x0000000000000000000000000000000000000000",
        creator: "0x0000000000000000000000000000000000000000",
        description: "Error loading token information",
        mediaURI: "ipfs://placeholder",
        initialSupply: "0",
        createdAt: new Date().toISOString(),
        creatorFeeBps: 200,
        protocolFeeBps: 200,
        currentPrice: "0",
        marketCap: "0",
        holders: 0,
        priceChange24h: 0,
        volume24h: "0"
      });
    }
  });

  // This endpoint is now redundant as /api/coins handles fetching from blockchain
  // app.get("/api/coins/address/:contractAddress", async (req, res) => {
  //   try {
  //     const coin = await storage.getCreatorCoinByAddress(req.params.contractAddress);
  //     if (!coin) {
  //       return res.status(404).json({ message: "Coin not found" });
  //     }
  //     res.json(coin);
  //   } catch (error) {
  //     res.status(500).json({ message: "Failed to get coin" });
  //   }
  // });

  app.get("/api/coins/creator/:address", async (req, res) => {
    try {
      const coinsByCreator = await storage.getCreatorCoinsByCreator(req.params.address);
      res.json(coinsByCreator);
    } catch (error) {
      res.status(500).json({ message: "Failed to get creator coins" });
    }
  });

  // Create a new creator coin
  app.post("/api/coins", async (req, res) => {
    try {
      const coinData = req.body;
      console.log("Creating coin with data:", coinData);

      // Validate required fields
      if (!coinData.contractAddress || !coinData.name || !coinData.symbol || !coinData.creatorAddress) {
        console.error("Missing required fields:", {
          contractAddress: !!coinData.contractAddress,
          name: !!coinData.name,
          symbol: !!coinData.symbol,
          creatorAddress: !!coinData.creatorAddress
        });
        return res.status(400).json({ error: "Missing required fields" });
      }

      // Use the existing schema for insertion to ensure data integrity
      const [newCoin] = await db.insert(creatorCoins).values({
        ...coinData,
        contractAddress: coinData.contractAddress.toLowerCase(), // Ensure address is lowercased
        creatorAddress: coinData.creatorAddress.toLowerCase(), // Ensure address is lowercased
        createdAt: new Date(),
        updatedAt: new Date(),
      }).returning();

      console.log("Successfully created coin:", newCoin);
      res.json(newCoin);
    } catch (error) {
      console.error("Error creating coin:", error);
      res.status(500).json({ error: "Failed to create coin" });
    }
  });

  app.patch("/api/coins/:id", async (req, res) => {
    try {
      const updates = req.body;
      const coin = await storage.updateCreatorCoin(req.params.id, updates);
      if (!coin) {
        return res.status(404).json({ message: "Coin not found" });
      }
      res.json(coin);
    } catch (error) {
      res.status(500).json({ message: "Failed to update coin" });
    }
  });

  // Transaction routes
  app.get("/api/transactions/user/:address", async (req, res) => {
    try {
      const transactions = await storage.getTransactionsByUser(req.params.address);
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ message: "Failed to get transactions" });
    }
  });

  app.get('/api/transactions/coin/:coinId', async (req, res) => {
    try {
      const { coinId } = req.params;
      // This would fetch from blockchain or database
      const mockTransactions = [
        {
          id: '1',
          type: 'buy' as const,
          amount: '10.5',
          price: '0.85',
          timestamp: new Date().toISOString(),
          user: '0x1234...5678'
        }
      ];
      res.json(mockTransactions);
    } catch (error) {
      console.error('Error fetching transactions:', error);
      res.status(500).json({ error: 'Failed to fetch transactions' });
    }
  });

  // Social features
  app.post('/api/social/follow', async (req, res) => {
    try {
      const { followingId } = req.body;
      // In a real app, you'd authenticate the user and store in database
      const follow = {
        id: Date.now().toString(),
        followerId: 'current-user', // Get from auth
        followingId,
        createdAt: new Date().toISOString()
      };

      // Create notification for the followed user
      const notification = {
        id: Date.now().toString(),
        userId: followingId,
        type: 'follow',
        title: 'New Follower',
        message: 'Someone started following you!',
        read: false,
        createdAt: new Date().toISOString()
      };

      res.json(follow);
    } catch (error) {
      console.error('Error following user:', error);
      res.status(500).json({ error: 'Failed to follow user' });
    }
  });

  app.post('/api/social/unfollow', async (req, res) => {
    try {
      const { followingId } = req.body;
      // Remove follow relationship from database
      res.json({ success: true });
    } catch (error) {
      console.error('Error unfollowing user:', error);
      res.status(500).json({ error: 'Failed to unfollow user' });
    }
  });

  app.get('/api/social/follow-status/:userId', async (req, res) => {
    try {
      const { userId } = req.params;
      // Check follow status in database
      const followStatus = {
        isFollowing: Math.random() > 0.5,
        isFollower: Math.random() > 0.5
      };
      res.json(followStatus);
    } catch (error) {
      console.error('Error getting follow status:', error);
      res.status(500).json({ error: 'Failed to get follow status' });
    }
  });

  app.post('/api/social/friend-request', async (req, res) => {
    try {
      const { receiverId } = req.body;
      const friendRequest = {
        id: Date.now().toString(),
        senderId: 'current-user', // Get from auth
        receiverId,
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // Create notification
      const notification = {
        id: Date.now().toString(),
        userId: receiverId,
        type: 'friend_request',
        title: 'Friend Request',
        message: 'You have a new friend request!',
        data: { requestId: friendRequest.id },
        read: false,
        createdAt: new Date().toISOString()
      };

      res.json(friendRequest);
    } catch (error) {
      console.error('Error sending friend request:', error);
      res.status(500).json({ error: 'Failed to send friend request' });
    }
  });

  app.post('/api/social/friend-request/:requestId/:action', async (req, res) => {
    try {
      const { requestId, action } = req.params;
      // Update friend request status in database
      res.json({ success: true });
    } catch (error) {
      console.error('Error responding to friend request:', error);
      res.status(500).json({ error: 'Failed to respond to friend request' });
    }
  });

  app.post('/api/social/comment', async (req, res) => {
    try {
      const { coinId, content, parentId } = req.body;
      const comment = {
        id: Date.now().toString(),
        content,
        userId: 'current-user', // Get from auth
        coinId,
        parentId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        user: {
          id: 'current-user',
          address: '0x1234567890123456789012345678901234567890',
          username: 'User',
          followersCount: 0,
          followingCount: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        replies: []
      };
      res.json(comment);
    } catch (error) {
      console.error('Error adding comment:', error);
      res.status(500).json({ error: 'Failed to add comment' });
    }
  });

  app.get('/api/social/comments/:coinId', async (req, res) => {
    try {
      const { coinId } = req.params;
      // Fetch comments from database with user info and replies
      const mockComments = [
        {
          id: '1',
          content: 'This coin looks promising! 🚀',
          userId: 'user1',
          coinId,
          createdAt: new Date(Date.now() - 3600000).toISOString(),
          updatedAt: new Date(Date.now() - 3600000).toISOString(),
          user: {
            id: 'user1',
            address: '0x1111111111111111111111111111111111111111',
            username: 'CryptoFan',
            followersCount: 125,
            followingCount: 89,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          replies: [
            {
              id: '2',
              content: 'I agree! The fundamentals are strong.',
              userId: 'user2',
              coinId,
              parentId: '1',
              createdAt: new Date(Date.now() - 1800000).toISOString(),
              updatedAt: new Date(Date.now() - 1800000).toISOString(),
              user: {
                id: 'user2',
                address: '0x2222222222222222222222222222222222222222',
                username: 'Investor',
                followersCount: 234,
                followingCount: 156,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
              },
              replies: []
            }
          ]
        }
      ];
      res.json(mockComments);
    } catch (error) {
      console.error('Error fetching comments:', error);
      res.status(500).json({ error: 'Failed to fetch comments' });
    }
  });

  app.post('/api/social/share', async (req, res) => {
    try {
      const { coinId, platform } = req.body;
      const share = {
        id: Date.now().toString(),
        userId: 'current-user', // Get from auth
        coinId,
        platform,
        createdAt: new Date().toISOString()
      };
      res.json(share);
    } catch (error) {
      console.error('Error sharing content:', error);
      res.status(500).json({ error: 'Failed to share content' });
    }
  });

  // Notifications
  app.get('/api/notifications/:userId', async (req, res) => {
    try {
      const { userId } = req.params;

      const notifications = db
        .select()
        .from(notifications)
        .where(eq(notifications.userId, userId))
        .orderBy(desc(notifications.createdAt))
        .all();

      res.json(notifications);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      res.status(500).json({ message: 'Failed to fetch notifications' });
    }
  });

  app.post('/api/notifications/:notificationId/read', async (req, res) => {
    try {
      const { notificationId } = req.params;

      db.update(notifications)
        .set({ read: true })
        .where(eq(notifications.id, notificationId))
        .run();

      res.json({ success: true });
    } catch (error) {
      console.error('Error marking notification as read:', error);
      res.status(500).json({ message: 'Failed to mark notification as read' });
    }
  });

  app.post('/api/notifications/:userId/read-all', async (req, res) => {
    try {
      const { userId } = req.params;

      db.update(notifications)
        .set({ read: true })
        .where(eq(notifications.userId, userId))
        .run();

      res.json({ success: true });
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      res.status(500).json({ message: 'Failed to mark all notifications as read' });
    }
  });

  // Users
  app.get('/api/users/:userId', async (req, res) => {
    try {
      const { userId } = req.params;
      const mockUser = {
        id: userId,
        address: userId,
        username: `User_${userId.slice(-4)}`,
        bio: 'Crypto enthusiast and creator coin supporter!',
        profileImageUrl: '',
        followersCount: Math.floor(Math.random() * 1000),
        followingCount: Math.floor(Math.random() * 500),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      res.json(mockUser);
    } catch (error) {
      console.error('Error fetching user:', error);
      res.status(500).json({ error: 'Failed to fetch user' });
    }
  });

  // Add sample data for testing
  app.post("/api/coins/sample", async (req, res) => {
    try {
      const sampleCoins = [
        {
          contractAddress: "0x1234567890123456789012345678901234567890",
          name: "Creator Coin 1",
          symbol: "CC1",
          description: "First sample creator coin",
          mediaURI: "ipfs://QmSample1",
          creatorAddress: "0xCreator1",
          creatorFeeBps: 200,
          initialSupply: "1000000",
          marketCap: "50000",
          currentPrice: "0.05",
          holders: 15,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          contractAddress: "0x2345678901234567890123456789012345678901",
          name: "Creator Coin 2",
          symbol: "CC2",
          description: "Second sample creator coin",
          mediaURI: "ipfs://QmSample2",
          creatorAddress: "0xCreator2",
          creatorFeeBps: 250,
          initialSupply: "2000000",
          marketCap: "75000",
          currentPrice: "0.0375",
          holders: 23,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const createdCoins = await db.insert(creatorCoins).values(sampleCoins).returning();
      console.log("Created sample coins:", createdCoins);
      res.json({ message: "Sample coins created", coins: createdCoins });
    } catch (error) {
      console.error("Error creating sample coins:", error);
      res.status(500).json({ error: "Failed to create sample coins" });
    }
  });

  // IPFS Upload endpoint
  app.post('/api/ipfs/upload', async (req, res) => {
    try {
      // For now, return a mock IPFS hash for demo purposes
      // In production, this would upload to actual IPFS (Web3.Storage, Pinata, etc.)
      const mockHash = `Qm${crypto.randomBytes(22).toString('base64').replace(/[+/]/g, '').slice(0, 44)}`;

      res.json({
        success: true,
        uri: `ipfs://${mockHash}`,
        hash: mockHash
      });
    } catch (error) {
      console.error('IPFS upload error:', error);
      res.status(500).json({ error: 'Failed to upload to IPFS' });
    }
  });

  // Check deployed coins from blockchain
  app.get('/api/coins/deployed', async (req, res) => {
    try {
      // This would connect to the blockchain and fetch deployed coins
      // For now, return deployment info
      const fs = await import('fs');
      const deploymentPath = './deployments/baseSepolia.json';

      if (fs.existsSync(deploymentPath)) {
        const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
        res.json({
          success: true,
          deployment,
          message: 'Factory contract deployed successfully'
        });
      } else {
        res.json({
          success: false,
          message: 'No deployment found'
        });
      }
    } catch (error) {
      console.error('Error checking deployment:', error);
      res.status(500).json({ error: 'Failed to check deployment' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}