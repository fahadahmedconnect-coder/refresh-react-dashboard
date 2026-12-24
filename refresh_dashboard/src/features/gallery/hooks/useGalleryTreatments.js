import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { galleryTreatmentApi } from '../services';

// Query keys factory
export const galleryTreatmentKeys = {
  all: ['gallery-treatments'],
  lists: () => [...galleryTreatmentKeys.all, 'list'],
  list: (filters) => [...galleryTreatmentKeys.lists(), filters],
  details: () => [...galleryTreatmentKeys.all, 'detail'],
  detail: (id) => [...galleryTreatmentKeys.details(), id],
};

// Get all treatments
export function useGalleryTreatments(params = {}) {
  return useQuery({
    queryKey: galleryTreatmentKeys.list(params),
    queryFn: () => galleryTreatmentApi.getTreatments(params),
  });
}

// Get single treatment
export function useGalleryTreatment(id) {
  return useQuery({
    queryKey: galleryTreatmentKeys.detail(id),
    queryFn: () => galleryTreatmentApi.getTreatment(id),
    enabled: !!id,
  });
}

// Create treatment
export function useCreateGalleryTreatment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: galleryTreatmentApi.createTreatment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: galleryTreatmentKeys.lists() });
    },
  });
}

// Update treatment
export function useUpdateGalleryTreatment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: galleryTreatmentApi.updateTreatment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: galleryTreatmentKeys.lists() });
      queryClient.invalidateQueries({ queryKey: galleryTreatmentKeys.details() });
    },
  });
}

// Delete treatment
export function useDeleteGalleryTreatment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: galleryTreatmentApi.deleteTreatment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: galleryTreatmentKeys.lists() });
    },
  });
}

// Upload cover image
export function useUploadTreatmentImage() {
  return useMutation({
    mutationFn: galleryTreatmentApi.uploadImage,
  });
}
