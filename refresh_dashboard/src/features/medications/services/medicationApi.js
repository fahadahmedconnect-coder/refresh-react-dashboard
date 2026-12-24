import { apiClient } from '@/shared/services';

export const medicationApi = {
  // Upload image and get URL
  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append('path', 'medication');
    formData.append('file', file);

    const { data } = await apiClient.post('/admin/upload-attachments', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  // Get all medications with optional search
  getMedications: async (params = {}) => {
    const { locationIds, id, ...rest } = params;

    // If ID is provided, fetch single medication
    if (id) {
      const { data } = await apiClient.get(`/admin/medication/${id}`);
      return data;
    }

    const queryParams = { ...rest };
    if (locationIds && locationIds.length > 0) {
      queryParams.location_id = JSON.stringify(locationIds.map(Number));
    }
    const { data } = await apiClient.get('/admin/medication', { params: queryParams });
    return data;
  },

  // Create new medication
  createMedication: async (medicationData) => {
    const { data } = await apiClient.post('/admin/medication', medicationData);
    return data;
  },

  // Update medication
  updateMedication: async ({ id, ...medicationData }) => {
    const { data } = await apiClient.patch(`/admin/medication/${id}`, medicationData);
    return data;
  },

  // Delete medication
  deleteMedication: async (id) => {
    const { data } = await apiClient.delete(`/admin/medication/${id}`);
    return data;
  },

  // Sync formulary from Pharmetika
  syncFormulary: async () => {
    const { data } = await apiClient.post('/admin/pharmetika/sync-formulary', {
      location_id: 1,
    });
    return data;
  },
};
