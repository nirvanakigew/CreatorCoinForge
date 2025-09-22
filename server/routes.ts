import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertCreatorCoinSchema, insertTransactionSchema } from "@shared/schema";
import { z } from "zod";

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
  // Get all coins
  app.get("/api/coins", async (c) => {
    try {
      console.log("Fetching all coins from storage...");
      const coins = await storage.getAllCreatorCoins();
      console.log(`Found ${coins.length} coins in storage:`, coins.map(c => ({ address: c.contractAddress, name: c.name })));
      res.json(coins);
    } catch (error) {
      console.error("Error fetching coins:", error);
      res.status(500).json({ message: "Failed to get coins" });
    }
  });

  app.get("/api/coins/:id", async (req, res) => {
    try {
      const coin = await storage.getCreatorCoin(req.params.id);
      if (!coin) {
        return res.status(404).json({ message: "Coin not found" });
      }
      res.json(coin);
    } catch (error) {
      res.status(500).json({ message: "Failed to get coin" });
    }
  });

  app.get("/api/coins/address/:contractAddress", async (req, res) => {
    try {
      const coin = await storage.getCreatorCoinByAddress(req.params.contractAddress);
      if (!coin) {
        return res.status(404).json({ message: "Coin not found" });
      }
      res.json(coin);
    } catch (error) {
      res.status(500).json({ message: "Failed to get coin" });
    }
  });

  app.get("/api/coins/creator/:address", async (req, res) => {
    try {
      const coins = await storage.getCreatorCoinsByCreator(req.params.address);
      res.json(coins);
    } catch (error) {
      res.status(500).json({ message: "Failed to get creator coins" });
    }
  });

  // Create a new coin
  app.post("/api/coins", async (c) => {
    try {
      const coinData = insertCreatorCoinSchema.parse(req.body);
      console.log("Storing new coin:", { address: coinData.contractAddress, name: coinData.name });
      const coin = await storage.createCreatorCoin(coinData);
      console.log("Coin stored successfully:", coin.id);
      res.status(201).json(coin);
    } catch (error) {
      if (error instanceof z.ZodError) {
        console.error("Error storing coin:", error);
        return res.status(400).json({ message: "Invalid coin data", errors: error.errors });
      }
      console.error("Error storing coin:", error);
      res.status(500).json({ message: "Failed to create coin" });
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
      // Fetch notifications from database
      const mockNotifications = [
        {
          id: '1',
          userId,
          type: 'follow',
          title: 'New Follower',
          message: 'CryptoFan started following you!',
          read: false,
          createdAt: new Date(Date.now() - 3600000).toISOString()
        },
        {
          id: '2',
          userId,
          type: 'comment',
          title: 'New Comment',
          message: 'Someone commented on your coin!',
          read: false,
          createdAt: new Date(Date.now() - 7200000).toISOString()
        },
        {
          id: '3',
          userId,
          type: 'friend_request',
          title: 'Friend Request',
          message: 'Investor sent you a friend request!',
          data: { requestId: 'req_123' },
          read: false,
          createdAt: new Date(Date.now() - 10800000).toISOString()
        }
      ];
      res.json(mockNotifications);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      res.status(500).json({ error: 'Failed to fetch notifications' });
    }
  });

  app.post('/api/notifications/:notificationId/read', async (req, res) => {
    try {
      const { notificationId } = req.params;
      // Mark notification as read in database
      res.json({ success: true });
    } catch (error) {
      console.error('Error marking notification as read:', error);
      res.status(500).json({ error: 'Failed to mark notification as read' });
    }
  });

  app.post('/api/notifications/:userId/read-all', async (req, res) => {
    try {
      const { userId } = req.params;
      // Mark all notifications as read for user
      res.json({ success: true });
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      res.status(500).json({ error: 'Failed to mark all notifications as read' });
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

  const httpServer = createServer(app);
  return httpServer;
}