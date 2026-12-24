import { apiClient } from '@/shared/services';

export const galleryCategoryApi = {
  // Get all categories with optional filters
  getCategories: async (params = {}) => {
    const { data } = await apiClient.get('/admin/gallery-category', { params });
    return data;
  },

  // Get single category by ID
  getCategory: async (id) => {
    const { data } = await apiClient.get(`/admin/gallery-category/${id}`);
    return data;
  },

  // Create new category
  createCategory: async (categoryData) => {
    const { data } = await apiClient.post('/admin/gallery-category', categoryData);
    return data;
  },

  // Update category
  updateCategory: async ({ id, ...categoryData }) => {
    const { data } = await apiClient.patch(`/admin/gallery-category/${id}`, categoryData);
    return data;
  },

  // Delete category
  deleteCategory: async (id) => {
    const { data } = await apiClient.delete(`/admin/gallery-category/${id}`);
    return data;
  },
};
