import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { aiDocsApi } from '../services';

// Query keys factory
export const aiDocsKeys = {
  all: ['ai-docs'],
  lists: () => [...aiDocsKeys.all, 'list'],
  list: (filters) => [...aiDocsKeys.lists(), filters],
  details: () => [...aiDocsKeys.all, 'detail'],
  detail: (id) => [...aiDocsKeys.details(), id],
};

// Get all AI documents
export function useAiDocs(params = {}) {
  return useQuery({
    queryKey: aiDocsKeys.list(params),
    queryFn: () => aiDocsApi.getAiDocs(params),
  });
}

// Get single AI document
export function useAiDoc(id) {
  return useQuery({
    queryKey: aiDocsKeys.detail(id),
    queryFn: () => aiDocsApi.getAiDoc(id),
    enabled: !!id,
  });
}

// Create AI document
export function useCreateAiDoc() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: aiDocsApi.createAiDoc,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: aiDocsKeys.lists() });
    },
  });
}

// Update AI document
export function useUpdateAiDoc() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: aiDocsApi.updateAiDoc,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: aiDocsKeys.lists() });
      queryClient.invalidateQueries({ queryKey: aiDocsKeys.detail(variables.id) });
    },
  });
}

// Delete AI document
export function useDeleteAiDoc() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: aiDocsApi.deleteAiDoc,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: aiDocsKeys.lists() });
    },
  });
}
