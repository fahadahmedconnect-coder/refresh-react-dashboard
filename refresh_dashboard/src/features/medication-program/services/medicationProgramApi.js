import { apiClient } from '@/shared/services';

export const medicationProgramApi = {
  // Get all medication program details (or single by ID)
  getMedicationPrograms: async (params = {}) => {
    const { locationIds, patient_id, id, ...rest } = params;

    // If ID is provided, fetch single program
    if (id) {
      const { data } = await apiClient.get(`/admin/user-medication-program-detail/${id}`);
      return data;
    }

    const queryParams = { ...rest };
    if (locationIds && locationIds.length > 0) {
      queryParams.location_id = JSON.stringify(locationIds.map(Number));
    }
    if (patient_id) {
      queryParams.patient_id = patient_id;
    }
    const { data } = await apiClient.get('/admin/user-medication-program-detail', { params: queryParams });
    return data;
  },

  // Update medication program status
  updateMedicationProgram: async ({ id, ...updateData }) => {
    const { data } = await apiClient.patch(`/admin/user-medication-program-detail/${id}`, updateData);
    return data;
  },
};
