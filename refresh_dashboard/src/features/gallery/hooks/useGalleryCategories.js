import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { galleryCategoryApi } from '../services';

// Query keys factory
export const galleryCategoryKeys = {
  all: ['gallery-categories'],
  lists: () => [...galleryCategoryKeys.all, 'list'],
  list: (filters) => [...galleryCategoryKeys.lists(), filters],
  details: () => [...galleryCategoryKeys.all, 'detail'],
  detail: (id) => [...galleryCategoryKeys.details(), id],
};

// Get all categories
export function useGalleryCategories(params = {}) {
  return useQuery({
    queryKey: galleryCategoryKeys.list(params),
    queryFn: () => galleryCategoryApi.getCategories(params),
  });
}

// Get single category
export function useGalleryCategory(id) {
  return useQuery({
    queryKey: galleryCategoryKeys.detail(id),
    queryFn: () => galleryCategoryApi.getCategory(id),
    enabled: !!id,
  });
}

// Create category
export function useCreateGalleryCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: galleryCategoryApi.createCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: galleryCategoryKeys.lists() });
    },
  });
}

// Update category
export function useUpdateGalleryCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: galleryCategoryApi.updateCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: galleryCategoryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: galleryCategoryKeys.details() });
    },
  });
}

// Delete category
export function useDeleteGalleryCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: galleryCategoryApi.deleteCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: galleryCategoryKeys.lists() });
    },
  });
}
