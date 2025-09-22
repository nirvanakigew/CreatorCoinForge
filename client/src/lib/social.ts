
import { type User, type Follow, type FriendRequest, type Comment, type Share } from '@shared/schema';

class SocialService {
  async followUser(followingId: string): Promise<Follow> {
    const response = await fetch('/api/social/follow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ followingId }),
    });
    if (!response.ok) throw new Error('Failed to follow user');
    return response.json();
  }

  async unfollowUser(followingId: string): Promise<void> {
    const response = await fetch('/api/social/unfollow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ followingId }),
    });
    if (!response.ok) throw new Error('Failed to unfollow user');
  }

  async sendFriendRequest(receiverId: string): Promise<FriendRequest> {
    const response = await fetch('/api/social/friend-request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ receiverId }),
    });
    if (!response.ok) throw new Error('Failed to send friend request');
    return response.json();
  }

  async respondToFriendRequest(requestId: string, action: 'accept' | 'reject'): Promise<void> {
    const response = await fetch(`/api/social/friend-request/${requestId}/${action}`, {
      method: 'POST',
    });
    if (!response.ok) throw new Error(`Failed to ${action} friend request`);
  }

  async addComment(coinId: string, content: string, parentId?: string): Promise<Comment> {
    const response = await fetch('/api/social/comment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ coinId, content, parentId }),
    });
    if (!response.ok) throw new Error('Failed to add comment');
    return response.json();
  }

  async getComments(coinId: string): Promise<Comment[]> {
    const response = await fetch(`/api/social/comments/${coinId}`);
    if (!response.ok) throw new Error('Failed to fetch comments');
    return response.json();
  }

  async shareContent(coinId: string, platform: string): Promise<Share> {
    const response = await fetch('/api/social/share', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ coinId, platform }),
    });
    if (!response.ok) throw new Error('Failed to share content');
    return response.json();
  }

  async getFollowStatus(userId: string): Promise<{ isFollowing: boolean; isFollower: boolean }> {
    const response = await fetch(`/api/social/follow-status/${userId}`);
    if (!response.ok) throw new Error('Failed to get follow status');
    return response.json();
  }

  async getUserProfile(userId: string): Promise<User> {
    const response = await fetch(`/api/users/${userId}`);
    if (!response.ok) throw new Error('Failed to get user profile');
    return response.json();
  }
}

export const socialService = new SocialService();
