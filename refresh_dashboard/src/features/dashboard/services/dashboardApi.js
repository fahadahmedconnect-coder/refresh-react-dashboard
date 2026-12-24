import { apiClient } from '@/shared/services';

export const dashboardApi = {
  // Get all dashboard data
  getDashboard: async (params = {}) => {
    const { locationIds = [] } = params;

    // Build query params - location_id accepts array format like [1,2,3]
    const queryParams = {};
    if (locationIds.length > 0) {
      queryParams.location_id = JSON.stringify(locationIds.map(Number));
    }

    const { data } = await apiClient.get('/admin/dashboard', { params: queryParams });
    return data.data; // API returns { code, message, data: {...} }
  },
};
