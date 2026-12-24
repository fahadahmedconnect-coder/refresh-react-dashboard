import { apiClient } from '@/shared/services';

export const redeemApi = {
  // Get all redeem requests with pagination and filters
  getRedeemRequests: async (params = {}) => {
    const { locationIds, patient_id, ...rest } = params;
    const queryParams = { ...rest };
    if (locationIds && locationIds.length > 0) {
      queryParams.location_id = JSON.stringify(locationIds.map(Number));
    }
    if (patient_id) {
      queryParams.patient_id = patient_id;
    }
    const { data } = await apiClient.get('/admin/redeem-request', { params: queryParams });
    return data;
  },

  // Update redeem request status
  updateRedeemRequest: async ({ id, status }) => {
    const { data } = await apiClient.patch(`/admin/redeem-request/${id}`, { status });
    return data;
  },
};
