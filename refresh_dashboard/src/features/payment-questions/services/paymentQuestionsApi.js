import { apiClient } from '@/shared/services';

export const paymentQuestionsApi = {
  // Get all payment questions with optional search
  getPaymentQuestions: async (params = {}) => {
    const { data } = await apiClient.get('/admin/payment-question', { params });
    return data;
  },

  // Create new payment question
  createPaymentQuestion: async (questionData) => {
    const { data } = await apiClient.post('/admin/payment-question', questionData);
    return data;
  },

  // Update payment question
  updatePaymentQuestion: async ({ id, ...questionData }) => {
    const { data } = await apiClient.patch(`/admin/payment-question/${id}`, questionData);
    return data;
  },

  // Delete payment question
  deletePaymentQuestion: async (id) => {
    const { data } = await apiClient.delete(`/admin/payment-question/${id}`);
    return data;
  },
};
