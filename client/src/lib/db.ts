
import { apiRequest } from "./queryClient";
import { type CreatorCoin } from "@shared/schema";

export const db = {
  creatorCoins: {
    findMany: async (): Promise<CreatorCoin[]> => {
      return apiRequest("GET", "/api/coins");
    },
    create: async (data: any): Promise<CreatorCoin> => {
      return apiRequest("POST", "/api/coins", data);
    }
  }
};
