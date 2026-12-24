import { apiClient } from '@/shared/services';

export const blogApi = {
  // Upload image and get URL
  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append('path', 'blog');
    formData.append('file', file);

    const { data } = await apiClient.post('/admin/upload-attachments', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  // Get all blogs with optional search
  getBlogs: async (params = {}) => {
    const { data } = await apiClient.get('/admin/blog', { params });
    return data;
  },

  // Create new blog
  createBlog: async (blogData) => {
    const { data } = await apiClient.post('/admin/blog', blogData);
    return data;
  },

  // Update blog
  updateBlog: async ({ id, ...blogData }) => {
    const { data } = await apiClient.patch(`/admin/blog/${id}`, blogData);
    return data;
  },

  // Delete blog
  deleteBlog: async (id) => {
    const { data } = await apiClient.delete(`/admin/blog/${id}`);
    return data;
  },
};
