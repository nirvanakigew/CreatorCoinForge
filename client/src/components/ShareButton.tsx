
import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { socialService } from '@/lib/social';
import { Share, Twitter, MessageSquare, Copy, ExternalLink } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ShareButtonProps {
  coinId: string;
  coinName: string;
  coinSymbol: string;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
}

export default function ShareButton({ 
  coinId, 
  coinName, 
  coinSymbol, 
  variant = 'ghost', 
  size = 'sm' 
}: ShareButtonProps) {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);

  const shareMutation = useMutation({
    mutationFn: (platform: string) => socialService.shareContent(coinId, platform),
    onSuccess: (_, platform) => {
      toast({
        title: "Shared successfully",
        description: `Content shared to ${platform}.`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to share content. Please try again.",
        variant: "destructive",
      });
    },
  });

  const shareUrl = `${window.location.origin}/coin/${coinId}`;
  const shareText = `Check out ${coinName} (${coinSymbol}) on Creator Coins!`;

  const handleShare = (platform: string) => {
    setIsOpen(false);
    
    switch (platform) {
      case 'twitter':
        window.open(
          `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`,
          '_blank'
        );
        break;
      case 'telegram':
        window.open(
          `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`,
          '_blank'
        );
        break;
      case 'discord':
        navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
        toast({
          title: "Copied to clipboard",
          description: "Share text copied! Paste it in Discord.",
        });
        break;
      case 'copy':
        navigator.clipboard.writeText(shareUrl);
        toast({
          title: "Link copied",
          description: "Share link copied to clipboard.",
        });
        break;
    }

    shareMutation.mutate(platform);
  };

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant={variant} size={size}>
          <Share className="w-4 h-4" />
          <span className="ml-1 hidden sm:inline">Share</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={() => handleShare('twitter')}>
          <Twitter className="w-4 h-4 mr-2" />
          Share on Twitter
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleShare('telegram')}>
          <MessageSquare className="w-4 h-4 mr-2" />
          Share on Telegram
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleShare('discord')}>
          <ExternalLink className="w-4 h-4 mr-2" />
          Share on Discord
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleShare('copy')}>
          <Copy className="w-4 h-4 mr-2" />
          Copy Link
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
