import { apiClient } from '@/shared/services';

export const scheduledNotificationApi = {
  // Get all scheduled notifications with pagination
  getScheduledNotifications: async (params = {}) => {
    const { page = 1, limit = 10, search = '', order = 'DESC' } = params;
    const { data } = await apiClient.get('/admin/scheduled-notification', {
      params: { page, limit, search, order },
    });
    return data;
  },

  // Create scheduled notification
  createScheduledNotification: async (payload) => {
    const {
      title,
      message,
      image_url,
      target_type,
      target_users,
      target_locations,
      user_type,
      cron_expression,
      scheduled_at,
      is_recurring,
      is_active,
    } = payload;

    const body = {
      title,
      message,
      target_type,
      is_recurring,
      is_active: is_active ?? true,
    };

    // Add optional image_url
    if (image_url) {
      body.image_url = image_url;
    }

    // Add target-specific fields based on target_type
    if (target_type === 'all') {
      body.user_type = user_type || ['USER'];
    } else if (target_type === 'users') {
      body.target_users = target_users;
    } else if (target_type === 'locations') {
      body.target_locations = target_locations;
      body.user_type = user_type || ['USER'];
    }

    // Add scheduling fields
    if (is_recurring) {
      body.cron_expression = cron_expression;
    } else {
      body.scheduled_at = scheduled_at;
    }

    const { data } = await apiClient.post('/admin/scheduled-notification', body);
    return data;
  },

  // Delete scheduled notification
  deleteScheduledNotification: async (id) => {
    const { data } = await apiClient.delete(`/admin/scheduled-notification/${id}`);
    return data;
  },
};
