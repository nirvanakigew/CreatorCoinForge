
import { type Notification } from '@shared/schema';

class NotificationService {
  async getNotifications(userId: string): Promise<Notification[]> {
    const response = await fetch(`/api/notifications/${userId}`);
    if (!response.ok) throw new Error('Failed to fetch notifications');
    return response.json();
  }

  async markAsRead(notificationId: string): Promise<void> {
    const response = await fetch(`/api/notifications/${notificationId}/read`, {
      method: 'POST',
    });
    if (!response.ok) throw new Error('Failed to mark notification as read');
  }

  async markAllAsRead(userId: string): Promise<void> {
    const response = await fetch(`/api/notifications/${userId}/read-all`, {
      method: 'POST',
    });
    if (!response.ok) throw new Error('Failed to mark all notifications as read');
  }
}

export const notificationService = new NotificationService();
