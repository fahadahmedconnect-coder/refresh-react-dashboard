import { apiClient } from '@/shared/services';

export const referralsApi = {
  // Get all referrals with pagination and filters
  getReferrals: async (params = {}) => {
    const { locationIds, ...rest } = params;
    const queryParams = { ...rest };
    if (locationIds && locationIds.length > 0) {
      queryParams.location_id = JSON.stringify(locationIds.map(Number));
    }
    const { data } = await apiClient.get('/admin/referral', { params: queryParams });
    return data;
  },

  // Confirm referral booking
  confirmBooking: async (id) => {
    const { data } = await apiClient.patch(`/admin/referral/${id}`, { status: 30 });
    return data;
  },
};
