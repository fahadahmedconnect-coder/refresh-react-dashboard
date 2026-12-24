import { apiClient } from '@/shared/services';

export const pointTierApi = {
  // Upload icon and get URL
  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append('path', 'point-tier');
    formData.append('file', file);

    const { data } = await apiClient.post('/admin/upload-attachments', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  // Get all point tiers with optional filters
  getPointTiers: async (params = {}) => {
    const { data } = await apiClient.get('/admin/point-tier', { params });
    return data;
  },

  // Create new point tier
  createPointTier: async (tierData) => {
    const { data } = await apiClient.post('/admin/point-tier', tierData);
    return data;
  },

  // Update point tier
  updatePointTier: async ({ id, ...updateData }) => {
    const { data } = await apiClient.patch(`/admin/point-tier/${id}`, updateData);
    return data;
  },

  // Delete point tier
  deletePointTier: async (id) => {
    const { data } = await apiClient.delete(`/admin/point-tier/${id}`);
    return data;
  },
};
