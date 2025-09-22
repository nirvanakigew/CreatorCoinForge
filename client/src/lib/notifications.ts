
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

  async createNotification(notification: {
    userId: string;
    type: string;
    title: string;
    message: string;
    data?: any;
  }): Promise<Notification> {
    const response = await fetch('/api/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(notification),
    });
    if (!response.ok) throw new Error('Failed to create notification');
    return response.json();
  }
}

export const notificationService = new NotificationService();
