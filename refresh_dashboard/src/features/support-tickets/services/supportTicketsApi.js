import { apiClient } from '@/shared/services';

export const supportTicketsApi = {
  // Get all support tickets with pagination
  getSupportTickets: async (params = {}) => {
    const { data } = await apiClient.get('/admin/support-tickets', { params });
    return data;
  },

  // Get single support ticket by ID (includes chat history)
  getSupportTicket: async (id) => {
    const { data } = await apiClient.get(`/admin/support-tickets/${id}`);
    return data;
  },

  // Update support ticket (status, admin_notes)
  updateSupportTicket: async ({ id, ...ticketData }) => {
    const { data } = await apiClient.patch(`/admin/support-tickets/${id}`, ticketData);
    return data;
  },
};
