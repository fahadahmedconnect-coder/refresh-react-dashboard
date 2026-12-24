import { apiClient } from '@/shared/services';

export const quickRepliesApi = {
  // Get all quick replies
  getQuickReplies: async (params = {}) => {
    const { data } = await apiClient.get('/admin/quick-replies', { params });
    return data;
  },

  // Get single quick reply by ID
  getQuickReply: async (id) => {
    const { data } = await apiClient.get(`/admin/quick-replies/${id}`);
    return data;
  },

  // Create new quick reply
  createQuickReply: async (replyData) => {
    const { data } = await apiClient.post('/admin/quick-replies', replyData);
    return data;
  },

  // Update quick reply
  updateQuickReply: async ({ id, ...replyData }) => {
    const { data } = await apiClient.patch(`/admin/quick-replies/${id}`, replyData);
    return data;
  },

  // Delete quick reply
  deleteQuickReply: async (id) => {
    const { data } = await apiClient.delete(`/admin/quick-replies/${id}`);
    return data;
  },
};
