import { apiClient } from '@/shared/services';

export const patientsApi = {
  // Get all patients with pagination
  getPatients: async (params = {}) => {
    const { locationIds, ...rest } = params;

    // Build query params - location_id accepts array format like [1,2,3]
    const queryParams = { ...rest };
    if (locationIds && locationIds.length > 0) {
      queryParams.location_id = JSON.stringify(locationIds.map(Number));
    }

    const { data } = await apiClient.get('/admin/patients', { params: queryParams });
    return data;
  },

  // Search patients globally (for header search)
  searchPatients: async (search) => {
    if (!search || search.trim().length < 2) return { data: [] };
    const { data } = await apiClient.get('/admin/patients', {
      params: { search, per_page: 10 },
    });
    return data;
  },

  // Get single patient by ID
  getPatient: async (id) => {
    const { data } = await apiClient.get(`/admin/patient/${id}`);
    return data;
  },

  // Assign provider to patient
  assignProvider: async ({ patient_id, provider_id }) => {
    const { data } = await apiClient.post('/admin/assign-provider', {
      patient_id,
      provider_id,
    });
    return data;
  },

  // Block patient
  blockPatient: async (id) => {
    const { data } = await apiClient.post(`/admin/block-user/${id}`);
    return data;
  },

  // Unblock patient
  unblockPatient: async (id) => {
    const { data } = await apiClient.post(`/admin/unblock-user/${id}`);
    return data;
  },

  // Change patient password
  changePatientPassword: async ({ id, new_password }) => {
    const { data } = await apiClient.post(`/admin/change-user-password/${id}`, { new_password });
    return data;
  },
};
