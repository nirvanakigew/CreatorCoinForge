import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import Layout from "@/components/Layout";
import { type CreatorCoin } from "@shared/schema";
import { Heart, MessageCircle } from "lucide-react";

export default function Explore() {
  const { data: coins = [], isLoading } = useQuery<CreatorCoin[]>({
    queryKey: ['/api/coins'],
  });

  return (
    <Layout>
      <div className="p-4 sm:p-6">
        {/* Grid Layout */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {isLoading ? (
            Array.from({ length: 9 }).map((_, i) => (
              <Card key={i} className="border-0 shadow-sm">
                <CardContent className="p-0">
                  <div className="aspect-square bg-gray-200 animate-pulse" />
                  <div className="p-4 space-y-2">
                    <div className="flex items-center space-x-2">
                      <div className="w-6 h-6 bg-gray-200 rounded-full animate-pulse" />
                      <div className="h-4 bg-gray-200 rounded animate-pulse flex-1" />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="h-4 bg-gray-200 rounded animate-pulse w-20" />
                      <div className="h-8 bg-gray-200 rounded animate-pulse w-16" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            coins.map((coin) => (
              <Card key={coin.id} className="border-0 shadow-sm hover:shadow-md transition-shadow group cursor-pointer" onClick={() => { window.location.href = `/trade/${coin.contractAddress}`}}>
                <CardContent className="p-0">
                  {/* Image */}
                  <div className="aspect-square bg-gradient-to-br from-blue-100 to-purple-100 relative overflow-hidden">
                    {coin.mediaURI ? (
                      <img
                        src={coin.mediaURI.replace('ipfs://', 'https://ipfs.io/ipfs/')}
                        alt={coin.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <span className="text-4xl font-bold text-gray-400">
                          {coin.symbol}
                        </span>
                      </div>
                    )}

                    {/* Overlay on hover */}
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200 flex items-center justify-center">
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex space-x-2">
                        <div className="bg-white rounded-full p-2">
                          <Heart className="w-4 h-4" />
                        </div>
                        <div className="bg-white rounded-full p-2">
                          <MessageCircle className="w-4 h-4" />
                        </div>
                      </div>
                    </div>

                    {/* NEW Badge */}
                    <div className="absolute top-3 left-3">
                      <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-500 text-white">
                        NEW
                      </span>
                    </div>
                  </div>

                  {/* Info */}
                  <div className="p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <div className="w-6 h-6 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center">
                        <span className="text-white text-xs font-medium">
                          {coin.name.charAt(0)}
                        </span>
                      </div>
                      <span className="font-medium text-gray-900">{coin.name}</span>
                      <span className="text-sm text-gray-500">{coin.symbol}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex flex-col">
                        <div className="text-sm font-medium text-green-600">
                          ${(Math.random() * 1000).toFixed(2)}
                        </div>
                        <div className="flex items-center text-xs text-gray-500">
                          <span>${(Math.random() * 10).toFixed(2)}</span>
                          <span className="mx-1">•</span>
                          <span>{Math.floor(Math.random() * 100)}</span>
                        </div>
                      </div>

                      <div className="text-xs text-gray-500">
                        {Math.floor(Math.random() * 60)}m
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Empty State */}
        {!isLoading && coins.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <MessageCircle className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No posts yet</h3>
            <p className="text-gray-500">Be the first to create a creator coin!</p>
          </div>
        )}
      </div>
    </Layout>
  );
}