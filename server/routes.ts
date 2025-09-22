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

  app.get("/api/transactions/coin/:coinId", async (req, res) => {
    try {
      const transactions = await storage.getTransactionsByCoin(req.params.coinId);
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ message: "Failed to get transactions" });
    }
  });

  app.post("/api/transactions", async (req, res) => {
    try {
      const transactionData = insertTransactionSchema.parse(req.body);
      const transaction = await storage.createTransaction(transactionData);
      res.status(201).json(transaction);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid transaction data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create transaction" });
    }
  });

  // Rewards routes
  app.get("/api/rewards/:address", async (req, res) => {
    try {
      const rewards = await storage.getRewardsByUser(req.params.address);
      res.json(rewards);
    } catch (error) {
      res.status(500).json({ message: "Failed to get rewards" });
    }
  });

  app.get("/api/rewards/:address/unclaimed", async (req, res) => {
    try {
      const rewards = await storage.getUnclaimedRewards(req.params.address);
      res.json(rewards);
    } catch (error) {
      res.status(500).json({ message: "Failed to get unclaimed rewards" });
    }
  });

  app.post("/api/rewards/:id/claim", async (req, res) => {
    try {
      const reward = await storage.claimReward(req.params.id);
      if (!reward) {
        return res.status(404).json({ message: "Reward not found or already claimed" });
      }
      res.json(reward);
    } catch (error) {
      res.status(500).json({ message: "Failed to claim reward" });
    }
  });

  // IPFS upload endpoint
  app.post("/api/ipfs/upload", async (req, res) => {
    try {
      // This would integrate with an IPFS service like web3.storage, Pinata, etc.
      // For now, return a placeholder URI
      const { filename, contentType } = req.body;
      const mockIPFSHash = `Qm${Math.random().toString(36).substring(2, 15)}`;
      const uri = `ipfs://${mockIPFSHash}`;

      res.json({ 
        uri, 
        gateway: `https://ipfs.io/ipfs/${mockIPFSHash}`,
        filename,
        contentType 
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to upload to IPFS" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}