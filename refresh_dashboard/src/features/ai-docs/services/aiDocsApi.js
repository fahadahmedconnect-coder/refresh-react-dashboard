import { apiClient } from '@/shared/services';

export const aiDocsApi = {
  // Get all AI documents with pagination
  getAiDocs: async (params = {}) => {
    const { data } = await apiClient.get('/admin/ai-docs', { params });
    return data;
  },

  // Get single AI document by ID
  getAiDoc: async (id) => {
    const { data } = await apiClient.get(`/admin/ai-docs/${id}`);
    return data;
  },

  // Create new text document
  createAiDoc: async (docData) => {
    const { data } = await apiClient.post('/admin/ai-docs/text', docData);
    return data;
  },

  // Update text document
  updateAiDoc: async ({ id, ...docData }) => {
    const { data } = await apiClient.patch(`/admin/ai-docs/${id}/text`, docData);
    return data;
  },

  // Delete AI document
  deleteAiDoc: async (id) => {
    const { data } = await apiClient.delete(`/admin/ai-docs/${id}`);
    return data;
  },
};
