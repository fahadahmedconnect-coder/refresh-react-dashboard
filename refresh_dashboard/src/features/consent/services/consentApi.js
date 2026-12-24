import { apiClient } from '@/shared/services';

export const consentApi = {
  // Get all consent submissions
  getConsentSubmissions: async (params = {}) => {
    const { locationIds, ...rest } = params;
    const queryParams = { ...rest };
    if (locationIds && locationIds.length > 0) {
      queryParams.location_id = JSON.stringify(locationIds.map(Number));
    }
    const { data } = await apiClient.get('/admin/consent-submission', { params: queryParams });
    return data;
  },

  // Approve consent submission
  approveSubmission: async (id) => {
    const { data } = await apiClient.post(`/admin/consent-submission/${id}/approve`);
    return data;
  },

  // Reject consent submission
  rejectSubmission: async (id) => {
    const { data } = await apiClient.post(`/admin/consent-submission/${id}/reject`);
    return data;
  },
};
