import { apiClient } from '@/shared/services';

export const pagesApi = {
  getPages: async (params = {}) => {
    const { page = 1, per_page = 20 } = params;
    const { data } = await apiClient.get('/admin/page', {
      params: { page, per_page },
    });
    return data;
  },

  getPage: async (id) => {
    const { data } = await apiClient.get(`/admin/page/${id}`);
    return data;
  },

  createPage: async (pageData) => {
    const { data } = await apiClient.post('/admin/page', pageData);
    return data;
  },

  deletePage: async (id) => {
    const { data } = await apiClient.delete(`/admin/page/${id}`);
    return data;
  },

  updatePage: async ({ id, ...pageData }) => {
    const { data } = await apiClient.patch(`/admin/page/${id}`, pageData);
    return data;
  },
};
