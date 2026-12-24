import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { galleryResultApi } from '../services';

// Query keys factory
export const galleryResultKeys = {
  all: ['gallery-results'],
  lists: () => [...galleryResultKeys.all, 'list'],
  list: (filters) => [...galleryResultKeys.lists(), filters],
  details: () => [...galleryResultKeys.all, 'detail'],
  detail: (id) => [...galleryResultKeys.details(), id],
};

// Get all results
export function useGalleryResults(params = {}) {
  return useQuery({
    queryKey: galleryResultKeys.list(params),
    queryFn: () => galleryResultApi.getResults(params),
  });
}

// Get single result
export function useGalleryResult(id) {
  return useQuery({
    queryKey: galleryResultKeys.detail(id),
    queryFn: () => galleryResultApi.getResult(id),
    enabled: !!id,
  });
}

// Create result
export function useCreateGalleryResult() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: galleryResultApi.createResult,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: galleryResultKeys.lists() });
    },
  });
}

// Update result
export function useUpdateGalleryResult() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: galleryResultApi.updateResult,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: galleryResultKeys.lists() });
      queryClient.invalidateQueries({ queryKey: galleryResultKeys.details() });
    },
  });
}

// Delete result
export function useDeleteGalleryResult() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: galleryResultApi.deleteResult,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: galleryResultKeys.lists() });
    },
  });
}

// Upload before/after image
export function useUploadResultImage() {
  return useMutation({
    mutationFn: galleryResultApi.uploadImage,
  });
}
