import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { paymentQuestionsApi } from '../services';

// Query keys factory
export const paymentQuestionsKeys = {
  all: ['paymentQuestions'],
  lists: () => [...paymentQuestionsKeys.all, 'list'],
  list: (filters) => [...paymentQuestionsKeys.lists(), filters],
};

// Get all payment questions
export function usePaymentQuestions(params = {}) {
  return useQuery({
    queryKey: paymentQuestionsKeys.list(params),
    queryFn: () => paymentQuestionsApi.getPaymentQuestions(params),
  });
}

// Create payment question
export function useCreatePaymentQuestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: paymentQuestionsApi.createPaymentQuestion,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentQuestionsKeys.lists() });
    },
  });
}

// Update payment question
export function useUpdatePaymentQuestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: paymentQuestionsApi.updatePaymentQuestion,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentQuestionsKeys.lists() });
    },
  });
}

// Delete payment question
export function useDeletePaymentQuestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: paymentQuestionsApi.deletePaymentQuestion,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentQuestionsKeys.lists() });
    },
  });
}
