import { apiClient } from '@/shared/services';

export const badgeApi = {
  // Get all badges with pagination
  getBadges: async (params = {}) => {
    const { data } = await apiClient.get('/admin/badge', { params });
    return data;
  },

  // Get single badge by ID
  getBadge: async (id) => {
    const { data } = await apiClient.get(`/admin/badge/${id}`);
    return data;
  },

  // Create new badge
  createBadge: async (badgeData) => {
    const { data } = await apiClient.post('/admin/badge', badgeData);
    return data;
  },

  // Update badge
  updateBadge: async ({ id, ...badgeData }) => {
    const { data } = await apiClient.patch(`/admin/badge/${id}`, badgeData);
    return data;
  },

  // Delete badge
  deleteBadge: async (id) => {
    const { data } = await apiClient.delete(`/admin/badge/${id}`);
    return data;
  },
};
