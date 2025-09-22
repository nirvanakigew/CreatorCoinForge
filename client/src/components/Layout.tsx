import React from 'react';
import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import WalletConnection from '@/components/WalletConnection';
import ThemeToggle from '@/components/ThemeToggle';
import {
  Home,
  Search,
  Plus,
  Bell,
  User,
  Compass,
  TrendingUp,
  Star,
  Grid3X3,
  List,
  Users,
  Calendar
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const [location] = useLocation();

  const sidebarItems = [
    { icon: Home, label: 'Home', href: '/' },
    { icon: Search, label: 'Search', href: '/search' },
    { icon: Plus, label: 'Create', href: '/create' },
    { icon: Users, label: 'Creators', href: '/creators' },
    { icon: Bell, label: 'Activity', href: '/activity' },
    { icon: User, label: 'Profile', href: '/profile' },
  ];

  const exploreItems = [
    { icon: Star, label: 'Featured', href: '/explore?tab=featured' },
    { icon: TrendingUp, label: 'Top Creators', href: '/creators' },
    { icon: Calendar, label: 'Weekly Top Traders', href: '/explore?tab=weekly' },
    { icon: Grid3X3, label: 'Videos', href: '/explore?tab=videos' },
    { icon: List, label: 'Top Posts', href: '/explore?tab=posts' },
  ];

  const isActive = (path: string) => {
    return location && typeof location === 'string' ? location.startsWith(path) : false;
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Sidebar - Hidden on mobile, shown on desktop */}
      <div className="hidden lg:flex lg:w-64 bg-background border-r border-border fixed left-0 top-0 h-full z-50 flex-col">
        {/* Logo */}
        <div className="p-6">
          <Link href="/">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <div className="w-5 h-5 bg-white rounded-full" />
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="px-4 flex-1">
          <div className="space-y-2">
            {sidebarItems.map((item) => (
              <Link key={item.href} href={item.href}>
                <div className={`w-full flex items-center px-3 py-3 rounded-lg transition-colors ${
                  isActive(item.href)
                    ? 'bg-accent text-accent-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
                }`}>
                  <item.icon className="w-5 h-5 flex-shrink-0" />
                  <span className="ml-3 font-medium">{item.label}</span>
                </div>
              </Link>
            ))}
          </div>
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 lg:ml-64">
        {/* Top Header */}
        <header className="bg-background border-b border-border sticky top-0 z-40">
          <div className="flex items-center justify-between px-4 lg:px-6 py-3 gap-4">
            {/* Mobile Logo */}
            <Link href="/" className="lg:hidden">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <div className="w-4 h-4 bg-white rounded-full" />
              </div>
            </Link>

            {/* Search */}
            <div className="flex-1 max-w-md">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search"
                  className="pl-10 bg-muted border-0 focus:bg-background focus:ring-2 focus:ring-ring w-full"
                />
              </div>
            </div>

            {/* Right Actions */}
            <div className="flex items-center space-x-2 lg:space-x-4">
              <ThemeToggle />
              <div className="hidden sm:block">
                <WalletConnection onConnectionChange={() => {}} />
              </div>
            </div>
          </div>

          {/* Sub Navigation for Explore */}
          {location?.startsWith('/explore') && (
            <div className="border-t border-border px-4 lg:px-6 py-2 overflow-x-auto">
              <div className="flex space-x-6 min-w-max">
                {exploreItems.map((item) => (
                  <Link key={item.href} href={item.href}>
                    <div className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      location?.includes(item.href.split('=')[1])
                        ? 'bg-accent text-accent-foreground'
                        : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
                    }`}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </header>

        {/* Page Content */}
        <main className="flex-1 pb-16 lg:pb-0">
          {children}
        </main>

        {/* Mobile Footer Navigation */}
        <div className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-md border-t border-border lg:hidden z-50 safe-area-pb">
          <div className="grid grid-cols-5 h-16 px-2">
            {sidebarItems.slice(0, 5).map((item) => (
              <Link key={item.href} href={item.href}>
                <div className={`flex flex-col items-center justify-center h-full transition-colors rounded-lg mx-1 ${
                  isActive(item.href)
                    ? 'text-primary bg-accent/50'
                    : 'text-muted-foreground hover:text-foreground hover:bg-accent/30'
                }`}>
                  <item.icon className="w-5 h-5 mb-1" />
                  <span className="text-xs font-medium truncate">{item.label}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}