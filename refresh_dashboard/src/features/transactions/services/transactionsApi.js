import { apiClient } from '@/shared/services';

export const transactionsApi = {
  // Create new transaction
  createTransaction: async (transactionData) => {
    const { data } = await apiClient.post('/admin/transaction', transactionData);
    return data;
  },
};
