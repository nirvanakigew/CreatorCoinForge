import { type User, type InsertUser, type CreatorCoin, type InsertCreatorCoin, type Transaction, type InsertTransaction, type Reward, type InsertReward } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Users
  getUser(address: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(address: string, updates: Partial<InsertUser>): Promise<User | undefined>;

  // Creator Coins
  getCreatorCoin(id: string): Promise<CreatorCoin | undefined>;
  getCreatorCoinByAddress(contractAddress: string): Promise<CreatorCoin | undefined>;
  getAllCreatorCoins(): Promise<CreatorCoin[]>;
  getCreatorCoinsByCreator(creatorAddress: string): Promise<CreatorCoin[]>;
  createCreatorCoin(coin: InsertCreatorCoin): Promise<CreatorCoin>;
  updateCreatorCoin(id: string, updates: Partial<InsertCreatorCoin>): Promise<CreatorCoin | undefined>;

  // Transactions
  getTransaction(id: string): Promise<Transaction | undefined>;
  getTransactionsByUser(userAddress: string): Promise<Transaction[]>;
  getTransactionsByCoin(coinId: string): Promise<Transaction[]>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;

  // Rewards
  getRewardsByUser(userAddress: string): Promise<Reward[]>;
  getUnclaimedRewards(userAddress: string): Promise<Reward[]>;
  createReward(reward: InsertReward): Promise<Reward>;
  claimReward(id: string): Promise<Reward | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private creatorCoins: Map<string, CreatorCoin> = new Map();
  private transactions: Map<string, Transaction> = new Map();
  private rewards: Map<string, Reward> = new Map();

  // Users
  async getUser(address: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.address === address);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      username: insertUser.username ?? null,
      avatar: insertUser.avatar ?? null,
      bio: insertUser.bio ?? null,
      id, 
      createdAt: new Date() 
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(address: string, updates: Partial<InsertUser>): Promise<User | undefined> {
    const user = await this.getUser(address);
    if (!user) return undefined;
    
    const updatedUser = { ...user, ...updates };
    this.users.set(user.id, updatedUser);
    return updatedUser;
  }

  // Creator Coins
  async getCreatorCoin(id: string): Promise<CreatorCoin | undefined> {
    return this.creatorCoins.get(id);
  }

  async getCreatorCoinByAddress(contractAddress: string): Promise<CreatorCoin | undefined> {
    return Array.from(this.creatorCoins.values()).find(coin => coin.contractAddress === contractAddress);
  }

  async getAllCreatorCoins(): Promise<CreatorCoin[]> {
    return Array.from(this.creatorCoins.values()).filter(coin => coin.isActive);
  }

  async getCreatorCoinsByCreator(creatorAddress: string): Promise<CreatorCoin[]> {
    return Array.from(this.creatorCoins.values()).filter(coin => coin.creatorAddress === creatorAddress);
  }

  async createCreatorCoin(insertCoin: InsertCreatorCoin): Promise<CreatorCoin> {
    const id = randomUUID();
    const coin: CreatorCoin = { 
      ...insertCoin, 
      description: insertCoin.description ?? null,
      mediaURI: insertCoin.mediaURI ?? null,
      id,
      currentPrice: "0",
      marketCap: "0",
      volume24h: "0",
      holders: 1,
      isActive: true,
      createdAt: new Date() 
    };
    this.creatorCoins.set(id, coin);
    return coin;
  }

  async updateCreatorCoin(id: string, updates: Partial<InsertCreatorCoin>): Promise<CreatorCoin | undefined> {
    const coin = this.creatorCoins.get(id);
    if (!coin) return undefined;
    
    const updatedCoin = { ...coin, ...updates };
    this.creatorCoins.set(id, updatedCoin);
    return updatedCoin;
  }

  // Transactions
  async getTransaction(id: string): Promise<Transaction | undefined> {
    return this.transactions.get(id);
  }

  async getTransactionsByUser(userAddress: string): Promise<Transaction[]> {
    return Array.from(this.transactions.values()).filter(tx => tx.userAddress === userAddress);
  }

  async getTransactionsByCoin(coinId: string): Promise<Transaction[]> {
    return Array.from(this.transactions.values()).filter(tx => tx.coinId === coinId);
  }

  async createTransaction(insertTransaction: InsertTransaction): Promise<Transaction> {
    const id = randomUUID();
    const transaction: Transaction = { 
      ...insertTransaction, 
      coinId: insertTransaction.coinId ?? null,
      price: insertTransaction.price ?? null,
      feePaid: insertTransaction.feePaid ?? null,
      id,
      timestamp: new Date() 
    };
    this.transactions.set(id, transaction);
    return transaction;
  }

  // Rewards
  async getRewardsByUser(userAddress: string): Promise<Reward[]> {
    return Array.from(this.rewards.values()).filter(reward => reward.userAddress === userAddress);
  }

  async getUnclaimedRewards(userAddress: string): Promise<Reward[]> {
    return Array.from(this.rewards.values()).filter(reward => 
      reward.userAddress === userAddress && !reward.claimed
    );
  }

  async createReward(insertReward: InsertReward): Promise<Reward> {
    const id = randomUUID();
    const reward: Reward = { 
      ...insertReward, 
      coinId: insertReward.coinId ?? null,
      id,
      claimed: false,
      claimedAt: null,
      createdAt: new Date() 
    };
    this.rewards.set(id, reward);
    return reward;
  }

  async claimReward(id: string): Promise<Reward | undefined> {
    const reward = this.rewards.get(id);
    if (!reward || reward.claimed) return undefined;
    
    const claimedReward = { ...reward, claimed: true, claimedAt: new Date() };
    this.rewards.set(id, claimedReward);
    return claimedReward;
  }
}

export const storage = new MemStorage();
