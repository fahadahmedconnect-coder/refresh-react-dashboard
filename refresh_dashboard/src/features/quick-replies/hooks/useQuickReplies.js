import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { quickRepliesApi } from '../services';

// Query keys factory
export const quickRepliesKeys = {
  all: ['quick-replies'],
  lists: () => [...quickRepliesKeys.all, 'list'],
  list: (filters) => [...quickRepliesKeys.lists(), filters],
  details: () => [...quickRepliesKeys.all, 'detail'],
  detail: (id) => [...quickRepliesKeys.details(), id],
};

// Get all quick replies
export function useQuickReplies(params = {}) {
  return useQuery({
    queryKey: quickRepliesKeys.list(params),
    queryFn: () => quickRepliesApi.getQuickReplies(params),
  });
}

// Get single quick reply
export function useQuickReply(id) {
  return useQuery({
    queryKey: quickRepliesKeys.detail(id),
    queryFn: () => quickRepliesApi.getQuickReply(id),
    enabled: !!id,
  });
}

// Create quick reply
export function useCreateQuickReply() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: quickRepliesApi.createQuickReply,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: quickRepliesKeys.lists() });
    },
  });
}

// Update quick reply
export function useUpdateQuickReply() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: quickRepliesApi.updateQuickReply,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: quickRepliesKeys.lists() });
      queryClient.invalidateQueries({ queryKey: quickRepliesKeys.detail(variables.id) });
    },
  });
}

// Delete quick reply
export function useDeleteQuickReply() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: quickRepliesApi.deleteQuickReply,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: quickRepliesKeys.lists() });
    },
  });
}
