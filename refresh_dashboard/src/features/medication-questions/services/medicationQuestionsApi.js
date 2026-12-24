import { apiClient } from '@/shared/services';

export const medicationQuestionsApi = {
  // Get all medication questions with pagination
  getQuestions: async (params = {}) => {
    const { data } = await apiClient.get('/admin/medication-question', { params });
    return data;
  },

  // Get single medication question by ID
  getQuestion: async (id) => {
    const { data } = await apiClient.get(`/admin/medication-question/${id}`);
    return data;
  },

  // Create new medication question
  createQuestion: async (questionData) => {
    const { data } = await apiClient.post('/admin/medication-question', questionData);
    return data;
  },

  // Update medication question
  updateQuestion: async ({ id, ...questionData }) => {
    const { data } = await apiClient.patch(`/admin/medication-question/${id}`, questionData);
    return data;
  },

  // Delete medication question
  deleteQuestion: async (id) => {
    const { data } = await apiClient.delete(`/admin/medication-question/${id}`);
    return data;
  },

  // Bulk create medication questions
  bulkCreateQuestions: async (questions) => {
    const { data } = await apiClient.post('/admin/medication-question/bulk', { questions });
    return data;
  },

  // Bulk update medication questions
  bulkUpdateQuestions: async (questions) => {
    const { data } = await apiClient.patch('/admin/medication-question/bulk', { questions });
    return data;
  },
};
