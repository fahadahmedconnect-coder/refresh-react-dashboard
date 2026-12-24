import { apiClient } from '@/shared/services';

export const notificationApi = {
  // Send push notification
  // target_type: 'all' | 'users' | 'locations'
  sendNotification: async (payload) => {
    const { title, message, image_url, target_type, target_users, target_locations, user_type } = payload;

    const body = {
      title,
      message,
      target_type,
    };

    // Add optional image_url
    if (image_url) {
      body.image_url = image_url;
    }

    // Add target-specific fields based on target_type
    if (target_type === 'all') {
      body.user_type = ['USER'];
    } else if (target_type === 'users') {
      body.target_users = target_users;
    } else if (target_type === 'locations') {
      body.target_locations = target_locations;
      body.user_type = ['USER'];
    }

    const { data } = await apiClient.post('/admin/send-notification', body);
    return data;
  },
};
