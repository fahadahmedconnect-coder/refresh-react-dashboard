import { useMutation } from '@tanstack/react-query';
import { transactionsApi } from '../services';

// Create transaction
export function useCreateTransaction() {
  return useMutation({
    mutationFn: transactionsApi.createTransaction,
  });
}
