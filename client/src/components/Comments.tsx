
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { socialService } from '@/lib/social';
import { type Comment } from '@shared/schema';
import { MessageCircle, Reply, Send } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface CommentsProps {
  coinId: string;
  userAddress?: string;
}

interface CommentItemProps {
  comment: Comment;
  onReply: (parentId: string) => void;
  level?: number;
}

function CommentItem({ comment, onReply, level = 0 }: CommentItemProps) {
  const maxLevel = 3;
  
  return (
    <div className={`${level > 0 ? 'ml-8 mt-3' : 'mt-4'} ${level > maxLevel ? 'ml-0' : ''}`}>
      <Card className="bg-gray-50">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-medium">
                {comment.user?.username?.[0] || comment.userId.slice(0, 2)}
              </span>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-medium text-sm">
                  {comment.user?.username || `${comment.userId.slice(0, 6)}...${comment.userId.slice(-4)}`}
                </span>
                <span className="text-xs text-gray-500">
                  {new Date(comment.createdAt).toLocaleString()}
                </span>
              </div>
              <p className="text-sm text-gray-700 mb-2">{comment.content}</p>
              {level < maxLevel && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onReply(comment.id)}
                  className="text-xs p-1 h-auto"
                >
                  <Reply className="w-3 h-3 mr-1" />
                  Reply
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
      
      {comment.replies && comment.replies.map((reply) => (
        <CommentItem
          key={reply.id}
          comment={reply}
          onReply={onReply}
          level={level + 1}
        />
      ))}
    </div>
  );
}

export default function Comments({ coinId, userAddress }: CommentsProps) {
  const [newComment, setNewComment] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: comments = [], isLoading } = useQuery<Comment[]>({
    queryKey: ['/api/social/comments', coinId],
    queryFn: () => socialService.getComments(coinId),
    enabled: !!coinId,
  });

  const addCommentMutation = useMutation({
    mutationFn: ({ content, parentId }: { content: string; parentId?: string }) =>
      socialService.addComment(coinId, content, parentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/social/comments', coinId] });
      setNewComment('');
      setReplyTo(null);
      toast({
        title: "Comment added",
        description: "Your comment has been posted successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to post comment. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !userAddress) return;

    addCommentMutation.mutate({
      content: newComment.trim(),
      parentId: replyTo || undefined,
    });
  };

  const handleReply = (parentId: string) => {
    setReplyTo(parentId);
    // You could scroll to the comment form here
  };

  const handleCancelReply = () => {
    setReplyTo(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <MessageCircle className="w-5 h-5" />
        <h3 className="font-medium">Comments ({comments.length})</h3>
      </div>

      {userAddress && (
        <form onSubmit={handleSubmit} className="space-y-3">
          {replyTo && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <span>Replying to comment</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleCancelReply}
                className="h-auto p-1 text-xs"
              >
                Cancel
              </Button>
            </div>
          )}
          <div className="flex gap-2">
            <Textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder={replyTo ? "Write a reply..." : "Write a comment..."}
              className="flex-1 min-h-[80px]"
            />
            <Button
              type="submit"
              disabled={!newComment.trim() || addCommentMutation.isPending}
              className="self-end"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="text-center py-8 text-gray-500">Loading comments...</div>
      ) : comments.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          No comments yet. Be the first to comment!
        </div>
      ) : (
        <div className="space-y-2">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              onReply={handleReply}
            />
          ))}
        </div>
      )}
    </div>
  );
}
