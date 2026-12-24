import { apiClient } from '@/shared/services';

export const pharmetikaProductApi = {
  // Get all Pharmetika products
  getProducts: async (params = {}) => {
    const { data } = await apiClient.get('/admin/pharmetika-product', { params });
    return data;
  },

  // Get single Pharmetika product
  getProduct: async (id) => {
    const { data } = await apiClient.get(`/admin/pharmetika-product/${id}`);
    return data;
  },

  // Create Pharmetika product
  createProduct: async (productData) => {
    const { data } = await apiClient.post('/admin/pharmetika-product', productData);
    return data;
  },

  // Update Pharmetika product
  updateProduct: async ({ id, ...productData }) => {
    const { data } = await apiClient.patch(`/admin/pharmetika-product/${id}`, productData);
    return data;
  },

  // Delete Pharmetika product
  deleteProduct: async (id) => {
    const { data } = await apiClient.delete(`/admin/pharmetika-product/${id}`);
    return data;
  },

  // Sync formulary from Pharmetika
  syncFormulary: async (locationId) => {
    const { data } = await apiClient.post('/admin/pharmetika/sync-formulary', {
      location_id: locationId,
    });
    return data;
  },
};
