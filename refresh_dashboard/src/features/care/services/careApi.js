import { apiClient } from '@/shared/services';

export const careApi = {
  // Upload image and get URL
  uploadImage: async (file, path = 'care') => {
    const formData = new FormData();
    formData.append('path', path);
    formData.append('file', file);

    const { data } = await apiClient.post('/admin/upload-attachments', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  // ==================== CARE CATEGORIES ====================

  // Get all care categories with optional params
  getCategories: async (params = {}) => {
    const { data } = await apiClient.get('/admin/care-category', { params });
    return data;
  },

  // Get single care category
  getCategory: async (id) => {
    const { data } = await apiClient.get(`/admin/care-category/${id}`);
    return data;
  },

  // Create new care category
  createCategory: async (categoryData) => {
    const { data } = await apiClient.post('/admin/care-category', categoryData);
    return data;
  },

  // Update care category
  updateCategory: async ({ id, ...categoryData }) => {
    const { data } = await apiClient.patch(`/admin/care-category/${id}`, categoryData);
    return data;
  },

  // Delete care category
  deleteCategory: async (id) => {
    const { data } = await apiClient.delete(`/admin/care-category/${id}`);
    return data;
  },

  // ==================== CARE GUIDES ====================

  // Get all care guides with optional params
  getGuides: async (params = {}) => {
    const { data } = await apiClient.get('/admin/care-guide', { params });
    return data;
  },

  // Get single care guide
  getGuide: async (id) => {
    const { data } = await apiClient.get(`/admin/care-guide/${id}`);
    return data;
  },

  // Create new care guide
  createGuide: async (guideData) => {
    const { data } = await apiClient.post('/admin/care-guide', guideData);
    return data;
  },

  // Update care guide
  updateGuide: async ({ id, ...guideData }) => {
    const { data } = await apiClient.patch(`/admin/care-guide/${id}`, guideData);
    return data;
  },

  // Delete care guide
  deleteGuide: async (id) => {
    const { data } = await apiClient.delete(`/admin/care-guide/${id}`);
    return data;
  },
};
