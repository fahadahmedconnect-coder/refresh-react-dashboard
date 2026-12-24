import { apiClient } from '@/shared/services';

export const orderApi = {
  // Get shipping methods (optionally filter by medication_ids)
  getShippingMethods: async (medicationIds = []) => {
    const params = {};
    if (medicationIds.length > 0) {
      params.medication_ids = medicationIds.join(',');
    }
    const { data } = await apiClient.get('/admin/shipping-methods', { params });
    return data;
  },

  // Sync shipping methods from Pharmetika
  syncShippingMethods: async () => {
    const { data } = await apiClient.post('/admin/pharmetika/sync-shipping');
    return data;
  },

  // Get all orders with optional filters
  getOrders: async (params = {}) => {
    const { locationIds, ...rest } = params;
    const queryParams = { ...rest };
    if (locationIds && locationIds.length > 0) {
      queryParams.location_id = JSON.stringify(locationIds.map(Number));
    }
    const { data } = await apiClient.get('/admin/order', { params: queryParams });
    return data;
  },

  // Get single order by ID
  getOrder: async (id) => {
    const { data } = await apiClient.get(`/admin/order/${id}`);
    return data;
  },

  // Create new order
  createOrder: async (orderData) => {
    const { data } = await apiClient.post('/admin/order', orderData);
    return data;
  },

  // Update order status
  updateOrder: async ({ id, ...updateData }) => {
    const { data } = await apiClient.patch(`/admin/order/${id}`, updateData);
    return data;
  },

  // Delete order
  deleteOrder: async (id) => {
    const { data } = await apiClient.delete(`/admin/order/${id}`);
    return data;
  },
};
