import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  address: text("address").notNull().unique(),
  username: text("username"),
  avatar: text("avatar"),
  bio: text("bio"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const creatorCoins = pgTable("creator_coins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  contractAddress: text("contract_address").notNull().unique(),
  name: text("name").notNull(),
  symbol: text("symbol").notNull(),
  description: text("description"),
  mediaURI: text("media_uri"),
  creatorAddress: text("creator_address").notNull(),
  creatorFeeBps: integer("creator_fee_bps").notNull(),
  initialSupply: decimal("initial_supply").notNull(),
  currentPrice: decimal("current_price"),
  marketCap: decimal("market_cap"),
  volume24h: decimal("volume_24h"),
  holders: integer("holders").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const transactions = pgTable("transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  txHash: text("tx_hash").notNull().unique(),
  coinId: varchar("coin_id").references(() => creatorCoins.id),
  userAddress: text("user_address").notNull(),
  type: text("type").notNull(), // 'buy', 'sell', 'claim', 'create'
  amount: decimal("amount").notNull(),
  price: decimal("price"),
  feePaid: decimal("fee_paid"),
  timestamp: timestamp("timestamp").defaultNow(),
});

export const rewards = pgTable("rewards", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  coinId: varchar("coin_id").references(() => creatorCoins.id),
  userAddress: text("user_address").notNull(),
  amount: decimal("amount").notNull(),
  claimed: boolean("claimed").default(false),
  claimedAt: timestamp("claimed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertCreatorCoinSchema = createInsertSchema(creatorCoins).omit({
  id: true,
  createdAt: true,
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  timestamp: true,
});

export const insertRewardSchema = createInsertSchema(rewards).omit({
  id: true,
  createdAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type CreatorCoin = typeof creatorCoins.$inferSelect;
export type InsertCreatorCoin = z.infer<typeof insertCreatorCoinSchema>;

export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;

export type Reward = typeof rewards.$inferSelect;
export type InsertReward = z.infer<typeof insertRewardSchema>;
