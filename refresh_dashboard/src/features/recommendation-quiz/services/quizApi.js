import { apiClient } from '@/shared/services';

export const quizApi = {
  // Get all quiz questions with pagination
  getQuestions: async (params = {}) => {
    const { data } = await apiClient.get('/admin/recommendation-quiz', { params });
    return data;
  },

  // Get single quiz question by ID
  getQuestion: async (id) => {
    const { data } = await apiClient.get(`/admin/recommendation-quiz/${id}`);
    return data;
  },

  // Create new quiz question
  createQuestion: async (questionData) => {
    const { data } = await apiClient.post('/admin/recommendation-quiz', questionData);
    return data;
  },

  // Update quiz question
  updateQuestion: async ({ id, ...questionData }) => {
    const { data } = await apiClient.patch(`/admin/recommendation-quiz/${id}`, questionData);
    return data;
  },

  // Delete quiz question
  deleteQuestion: async (id) => {
    const { data } = await apiClient.delete(`/admin/recommendation-quiz/${id}`);
    return data;
  },

  // Recommendation Tags (Master List)
  getTags: async (params = {}) => {
    const { data } = await apiClient.get('/admin/recommendation-tag', { params });
    return data;
  },

  // Search tags (server-side) - only tags attached to medications (for Quiz form)
  searchTags: async (search = '') => {
    const params = { is_active: true, used: true };
    if (search) {
      params.search = search;
    }
    const { data } = await apiClient.get('/admin/recommendation-tag', { params });
    return data;
  },

  // Search all tags (for Medication form - shows all tags)
  searchAllTags: async (search = '') => {
    const params = { is_active: true };
    if (search) {
      params.search = search;
    }
    const { data } = await apiClient.get('/admin/recommendation-tag', { params });
    return data;
  },

  createTag: async (tagData) => {
    const { data } = await apiClient.post('/admin/recommendation-tag', tagData);
    return data;
  },

  updateTag: async ({ id, ...tagData }) => {
    const { data } = await apiClient.patch(`/admin/recommendation-tag/${id}`, tagData);
    return data;
  },

  deleteTag: async (id) => {
    const { data } = await apiClient.delete(`/admin/recommendation-tag/${id}?confirm=true`);
    return data;
  },

  // Get single tag with medications
  getTag: async (id) => {
    const { data } = await apiClient.get(`/admin/recommendation-tag/${id}`);
    return data;
  },

  // Get medications by tags (for preview)
  getMedicationsByTags: async (tags) => {
    const { data } = await apiClient.get('/admin/medication', {
      params: { recommendation_tags: tags.join(',') },
    });
    return data;
  },
};
