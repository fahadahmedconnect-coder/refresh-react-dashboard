import { apiClient } from '@/shared/services';

export const streakApi = {
  // Get all streaks with pagination
  getStreaks: async (params = {}) => {
    const { data } = await apiClient.get('/admin/streak', { params });
    return data;
  },

  // Get single streak by ID
  getStreak: async (id) => {
    const { data } = await apiClient.get(`/admin/streak/${id}`);
    return data;
  },

  // Create new streak
  createStreak: async (streakData) => {
    const { data } = await apiClient.post('/admin/streak', streakData);
    return data;
  },

  // Update streak
  updateStreak: async ({ id, ...streakData }) => {
    const { data } = await apiClient.patch(`/admin/streak/${id}`, streakData);
    return data;
  },

  // Delete streak
  deleteStreak: async (id) => {
    const { data } = await apiClient.delete(`/admin/streak/${id}`);
    return data;
  },

  // Get user streaks (progress tracking)
  getUserStreaks: async (params = {}) => {
    const { data } = await apiClient.get('/admin/user-streak', { params });
    return data;
  },
};
