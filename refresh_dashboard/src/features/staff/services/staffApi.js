import { apiClient } from '@/shared/services';

export const staffApi = {
  // Get all staff with optional search and location filter
  getStaff: async (params = {}) => {
    const { data } = await apiClient.get('/admin/staff', { params });
    return data;
  },

  // Create new staff
  createStaff: async (staffData) => {
    const { data } = await apiClient.post('/admin/staff', staffData);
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

  // Delete staff
  deleteStaff: async (id) => {
    const { data } = await apiClient.delete(`/admin/staff/${id}`);
    return data;
  },
};
