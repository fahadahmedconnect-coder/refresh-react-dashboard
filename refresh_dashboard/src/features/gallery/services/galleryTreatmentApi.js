import { apiClient } from '@/shared/services';

export const galleryTreatmentApi = {
  // Upload cover image
  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append('path', 'gallery-treatment');
    formData.append('file', file);

    const { data } = await apiClient.post('/admin/upload-attachments', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  // Get all treatments with optional filters
  getTreatments: async (params = {}) => {
    const { data } = await apiClient.get('/admin/gallery-treatment', { params });
    return data;
  },

  // Get single treatment by ID
  getTreatment: async (id) => {
    const { data } = await apiClient.get(`/admin/gallery-treatment/${id}`);
    return data;
  },

  // Create new treatment
  createTreatment: async (treatmentData) => {
    const { data } = await apiClient.post('/admin/gallery-treatment', treatmentData);
    return data;
  },

  // Update treatment
  updateTreatment: async ({ id, ...treatmentData }) => {
    const { data } = await apiClient.patch(`/admin/gallery-treatment/${id}`, treatmentData);
    return data;
  },

  // Delete treatment
  deleteTreatment: async (id) => {
    const { data } = await apiClient.delete(`/admin/gallery-treatment/${id}`);
    return data;
  },
};
