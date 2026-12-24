import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { medicationQuestionsApi } from '../services';

// Query keys factory
export const medicationQuestionsKeys = {
  all: ['medication-questions'],
  lists: () => [...medicationQuestionsKeys.all, 'list'],
  list: (filters) => [...medicationQuestionsKeys.lists(), filters],
  details: () => [...medicationQuestionsKeys.all, 'detail'],
  detail: (id) => [...medicationQuestionsKeys.details(), id],
};

// Get all medication questions
export function useMedicationQuestions(params = {}) {
  return useQuery({
    queryKey: medicationQuestionsKeys.list(params),
    queryFn: () => medicationQuestionsApi.getQuestions(params),
  });
}

// Get single medication question
export function useMedicationQuestion(id) {
  return useQuery({
    queryKey: medicationQuestionsKeys.detail(id),
    queryFn: () => medicationQuestionsApi.getQuestion(id),
    enabled: !!id,
  });
}

// Create medication question
export function useCreateMedicationQuestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: medicationQuestionsApi.createQuestion,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: medicationQuestionsKeys.lists() });
    },
  });
}

// Update medication question
export function useUpdateMedicationQuestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: medicationQuestionsApi.updateQuestion,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: medicationQuestionsKeys.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: medicationQuestionsKeys.lists() });
    },
  });
}

// Delete medication question
export function useDeleteMedicationQuestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: medicationQuestionsApi.deleteQuestion,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: medicationQuestionsKeys.lists() });
    },
  });
}

// Bulk create medication questions
export function useBulkCreateMedicationQuestions() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: medicationQuestionsApi.bulkCreateQuestions,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: medicationQuestionsKeys.lists() });
    },
  });
}

// Bulk update medication questions
export function useBulkUpdateMedicationQuestions() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: medicationQuestionsApi.bulkUpdateQuestions,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: medicationQuestionsKeys.lists() });
    },
  });
}
