import { apiClient } from '@/shared/services';

export const serviceApi = {
  // Upload image and get URL
  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append('path', 'service');
    formData.append('file', file);

    const { data } = await apiClient.post('/admin/upload-attachments', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  // Get all services with optional search
  getServices: async (params = {}) => {
    const { locationIds, ...rest } = params;
    const queryParams = { ...rest };
    if (locationIds && locationIds.length > 0) {
      queryParams.location_id = JSON.stringify(locationIds.map(Number));
    }
    const { data } = await apiClient.get('/admin/service', { params: queryParams });
    return data;
  },

  // Create new service
  createService: async (serviceData) => {
    const { data } = await apiClient.post('/admin/service', serviceData);
    return data;
  },

  // Update service
  updateService: async ({ id, ...serviceData }) => {
    const { data } = await apiClient.patch(`/admin/service/${id}`, serviceData);
    return data;
  },

  // Delete service
  deleteService: async (id) => {
    const { data } = await apiClient.delete(`/admin/service/${id}`);
    return data;
  },
};
