import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { pagesApi } from '../services';

// Query keys factory
export const pagesKeys = {
  all: ['pages'],
  lists: () => [...pagesKeys.all, 'list'],
  list: (params) => [...pagesKeys.lists(), params],
  details: () => [...pagesKeys.all, 'detail'],
  detail: (id) => [...pagesKeys.details(), id],
};

export function usePages(params = {}) {
  return useQuery({
    queryKey: pagesKeys.list(params),
    queryFn: () => pagesApi.getPages(params),
  });
}

export function usePage(id) {
  return useQuery({
    queryKey: pagesKeys.detail(id),
    queryFn: () => pagesApi.getPage(id),
    enabled: !!id,
  });
}

export function useCreatePage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: pagesApi.createPage,
    onSuccess: () => {
      // Invalidate pages list to refetch
      queryClient.invalidateQueries({ queryKey: pagesKeys.lists() });
    },
  });
}

export function useDeletePage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: pagesApi.deletePage,
    onSuccess: () => {
      // Invalidate pages list to refetch
      queryClient.invalidateQueries({ queryKey: pagesKeys.lists() });
    },
  });
}

export function useUpdatePage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: pagesApi.updatePage,
    onSuccess: (_, variables) => {
      // Invalidate pages list and the specific page detail
      queryClient.invalidateQueries({ queryKey: pagesKeys.lists() });
      queryClient.invalidateQueries({ queryKey: pagesKeys.detail(variables.id) });
    },
  });
}
