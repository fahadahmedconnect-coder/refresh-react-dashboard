import { apiClient } from '@/shared/services';

export const faqsApi = {
  // Get all FAQs with optional search
  getFaqs: async (params = {}) => {
    const { data } = await apiClient.get('/admin/faq', { params });
    return data;
  },

  // Create new FAQ
  createFaq: async (faqData) => {
    const { data } = await apiClient.post('/admin/faq', faqData);
    return data;
  },

  // Update FAQ
  updateFaq: async ({ id, ...faqData }) => {
    const { data } = await apiClient.patch(`/admin/faq/${id}`, faqData);
    return data;
  },

  // Delete FAQ
  deleteFaq: async (id) => {
    const { data } = await apiClient.delete(`/admin/faq/${id}`);
    return data;
  },
};
