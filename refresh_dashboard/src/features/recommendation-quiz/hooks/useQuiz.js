import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { quizApi } from '../services';

// Query keys factory
export const quizKeys = {
  all: ['recommendation-quiz'],
  lists: () => [...quizKeys.all, 'list'],
  list: (filters) => [...quizKeys.lists(), filters],
  details: () => [...quizKeys.all, 'detail'],
  detail: (id) => [...quizKeys.details(), id],
};

// Tag query keys factory
export const tagKeys = {
  all: ['recommendation-tags'],
  lists: () => [...tagKeys.all, 'list'],
  list: (filters) => [...tagKeys.lists(), filters],
};

// Get all quiz questions
export function useQuizQuestions(params = {}) {
  return useQuery({
    queryKey: quizKeys.list(params),
    queryFn: () => quizApi.getQuestions(params),
  });
}

// Get single quiz question
export function useQuizQuestion(id) {
  return useQuery({
    queryKey: quizKeys.detail(id),
    queryFn: () => quizApi.getQuestion(id),
    enabled: !!id,
  });
}

// Create quiz question
export function useCreateQuizQuestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: quizApi.createQuestion,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: quizKeys.lists() });
    },
  });
}

// Update quiz question
export function useUpdateQuizQuestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: quizApi.updateQuestion,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: quizKeys.lists() });
      queryClient.invalidateQueries({ queryKey: quizKeys.detail(variables.id) });
    },
  });
}

// Delete quiz question
export function useDeleteQuizQuestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: quizApi.deleteQuestion,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: quizKeys.lists() });
    },
  });
}

// ============ RECOMMENDATION TAGS ============

// Get all recommendation tags
export function useRecommendationTags(params = {}) {
  return useQuery({
    queryKey: tagKeys.list(params),
    queryFn: () => quizApi.getTags(params),
  });
}

// Search recommendation tags (server-side) - only used tags (for Quiz form)
export function useSearchRecommendationTags(search = '') {
  return useQuery({
    queryKey: ['recommendation-tags', 'search', 'used', search],
    queryFn: () => quizApi.searchTags(search),
    staleTime: 0, // Always fetch fresh data
  });
}

// Search all recommendation tags (for Medication form - shows all tags)
export function useSearchAllTags(search = '') {
  return useQuery({
    queryKey: ['recommendation-tags', 'search', 'all', search],
    queryFn: () => quizApi.searchAllTags(search),
    staleTime: 0, // Always fetch fresh data
  });
}

// Create recommendation tag
export function useCreateRecommendationTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: quizApi.createTag,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tagKeys.lists() });
    },
  });
}

// Update recommendation tag (also handles medication_ids attachment)
export function useUpdateRecommendationTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: quizApi.updateTag,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: tagKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ['recommendation-tags', 'detail', variables.id] });
    },
  });
}

// Delete recommendation tag
export function useDeleteRecommendationTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: quizApi.deleteTag,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tagKeys.lists() });
    },
  });
}

// Get single recommendation tag with medications
export function useRecommendationTag(id) {
  return useQuery({
    queryKey: ['recommendation-tags', 'detail', id],
    queryFn: () => quizApi.getTag(id),
    enabled: !!id,
  });
}

// Get medications by tags (for preview)
export function useMedicationsByTags(tags) {
  return useQuery({
    queryKey: ['medications-by-tags', tags],
    queryFn: () => quizApi.getMedicationsByTags(tags),
    enabled: tags && tags.length > 0,
  });
}
