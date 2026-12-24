import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { faqsApi } from '../services';

// Query keys factory
export const faqsKeys = {
  all: ['faqs'],
  lists: () => [...faqsKeys.all, 'list'],
  list: (filters) => [...faqsKeys.lists(), filters],
};

// Get all FAQs
export function useFaqs(params = {}) {
  return useQuery({
    queryKey: faqsKeys.list(params),
    queryFn: () => faqsApi.getFaqs(params),
  });
}

// Create FAQ
export function useCreateFaq() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: faqsApi.createFaq,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: faqsKeys.lists() });
    },
  });
}

// Update FAQ
export function useUpdateFaq() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: faqsApi.updateFaq,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: faqsKeys.lists() });
    },
  });
}

// Delete FAQ
export function useDeleteFaq() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: faqsApi.deleteFaq,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: faqsKeys.lists() });
    },
  });
}
