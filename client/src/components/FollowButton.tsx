
import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { socialService } from '@/lib/social';
import { UserPlus, UserMinus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface FollowButtonProps {
  userId: string;
  userAddress?: string;
  variant?: 'default' | 'outline' | 'secondary';
  size?: 'default' | 'sm' | 'lg';
}

export default function FollowButton({ 
  userId, 
  userAddress, 
  variant = 'outline', 
  size = 'sm' 
}: FollowButtonProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: followStatus } = useQuery({
    queryKey: ['/api/social/follow-status', userId],
    queryFn: () => socialService.getFollowStatus(userId),
    enabled: !!userId,
  });

  const followMutation = useMutation({
    mutationFn: socialService.followUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/social/follow-status', userId] });
      toast({
        title: "Followed successfully",
        description: "You are now following this user.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to follow user. Please try again.",
        variant: "destructive",
      });
    },
  });

  const unfollowMutation = useMutation({
    mutationFn: socialService.unfollowUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/social/follow-status', userId] });
      toast({
        title: "Unfollowed successfully",
        description: "You are no longer following this user.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to unfollow user. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleFollow = () => {
    if (followStatus?.isFollowing) {
      unfollowMutation.mutate(userId);
    } else {
      followMutation.mutate(userId);
    }
  };

  if (!userId) return null;

  const isLoading = followMutation.isPending || unfollowMutation.isPending;
  const isFollowing = followStatus?.isFollowing;

  return (
    <Button
      variant={isFollowing ? 'secondary' : variant}
      size={size}
      onClick={handleFollow}
      disabled={isLoading}
      className="flex items-center gap-1"
    >
      {isFollowing ? (
        <>
          <UserMinus className="w-3 h-3" />
          Unfollow
        </>
      ) : (
        <>
          <UserPlus className="w-3 h-3" />
          Follow
        </>
      )}
    </Button>
  );
}
