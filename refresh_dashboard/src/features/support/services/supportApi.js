import { apiClient } from '@/shared/services';

export const supportApi = {
  // Get all support queries with optional search
  getSupportQueries: async (params = {}) => {
    const { locationIds, ...rest } = params;
    const queryParams = { ...rest };
    if (locationIds && locationIds.length > 0) {
      queryParams.location_id = JSON.stringify(locationIds.map(Number));
    }
    const { data } = await apiClient.get('/admin/support-query', { params: queryParams });
    return data;
  },

  // Update support query status
  updateSupportQuery: async ({ id, ...updateData }) => {
    const { data } = await apiClient.patch(`/admin/support-query/${id}`, updateData);
    return data;
  },

  // Delete support query
  deleteSupportQuery: async (id) => {
    const { data } = await apiClient.delete(`/admin/support-query/${id}`);
    return data;
  },
};
