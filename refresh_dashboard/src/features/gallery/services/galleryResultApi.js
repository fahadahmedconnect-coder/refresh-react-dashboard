import { apiClient } from '@/shared/services';

export const galleryResultApi = {
  // Upload before/after image
  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append('path', 'gallery-result');
    formData.append('file', file);

    const { data } = await apiClient.post('/admin/upload-attachments', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  // Get all results with optional filters
  getResults: async (params = {}) => {
    const { data } = await apiClient.get('/admin/gallery-result', { params });
    return data;
  },

  // Get single result by ID
  getResult: async (id) => {
    const { data } = await apiClient.get(`/admin/gallery-result/${id}`);
    return data;
  },

  // Create new result
  createResult: async (resultData) => {
    const { data } = await apiClient.post('/admin/gallery-result', resultData);
    return data;
  },

  // Update result
  updateResult: async ({ id, ...resultData }) => {
    const { data } = await apiClient.patch(`/admin/gallery-result/${id}`, resultData);
    return data;
  },

  // Delete result
  deleteResult: async (id) => {
    const { data } = await apiClient.delete(`/admin/gallery-result/${id}`);
    return data;
  },
};
