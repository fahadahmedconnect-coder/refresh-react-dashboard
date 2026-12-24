import { apiClient } from '@/shared/services';

export const providerApi = {
  // Get all providers with optional search
  getProviders: async (params = {}) => {
    const { locationIds, ...rest } = params;

    // Build query params - location_id accepts array format like [1,2,3]
    const queryParams = { ...rest };
    if (locationIds && locationIds.length > 0) {
      queryParams.location_id = JSON.stringify(locationIds.map(Number));
    }

    const { data } = await apiClient.get('/admin/provider', { params: queryParams });
    return data;
  },

  // Create new provider
  createProvider: async (providerData) => {
    const { data } = await apiClient.post('/admin/provider', providerData);
    return data;
  },

  // Update provider
  updateProvider: async ({ id, ...providerData }) => {
    const { data } = await apiClient.patch(`/admin/provider/${id}`, providerData);
    return data;
  },

  // Block user
  blockUser: async (id) => {
    const { data } = await apiClient.post(`/admin/block-user/${id}`);
    return data;
  },

  // Unblock user
  unblockUser: async (id) => {
    const { data } = await apiClient.post(`/admin/unblock-user/${id}`);
    return data;
  },

  // Change user password
  changeUserPassword: async ({ id, new_password }) => {
    const { data } = await apiClient.post(`/admin/change-user-password/${id}`, { new_password });
    return data;
  },

  // Delete provider
  deleteProvider: async (id) => {
    const { data } = await apiClient.delete(`/admin/provider/${id}`);
    return data;
  },
};
