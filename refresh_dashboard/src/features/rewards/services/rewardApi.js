import { apiClient } from '@/shared/services';

export const rewardApi = {
  // Get all rewards with optional search
  getRewards: async (params = {}) => {
    const { data } = await apiClient.get('/admin/reward-tier', { params });
    return data;
  },

  // Create new reward
  createReward: async (rewardData) => {
    const { data } = await apiClient.post('/admin/reward-tier', rewardData);
    return data;
  },

  // Update reward
  updateReward: async ({ id, ...rewardData }) => {
    const { data } = await apiClient.patch(`/admin/reward-tier/${id}`, rewardData);
    return data;
  },

  // Delete reward
  deleteReward: async (id) => {
    const { data } = await apiClient.delete(`/admin/reward-tier/${id}`);
    return data;
  },
};
