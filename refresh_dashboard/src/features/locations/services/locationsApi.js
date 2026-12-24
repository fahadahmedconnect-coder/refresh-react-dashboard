import { apiClient } from '@/shared/services';

export const locationsApi = {
  // Get all locations with optional search
  getLocations: async (params = {}) => {
    const { data } = await apiClient.get('/admin/location', { params });
    return data;
  },

  // Create new location
  createLocation: async (locationData) => {
    const { data } = await apiClient.post('/admin/location', locationData);
    return data;
  },

  // Update location
  updateLocation: async ({ id, ...locationData }) => {
    const { data } = await apiClient.patch(`/admin/location/${id}`, locationData);
    return data;
  },

  // Delete location
  deleteLocation: async (id) => {
    const { data } = await apiClient.delete(`/admin/location/${id}`);
    return data;
  },
};
