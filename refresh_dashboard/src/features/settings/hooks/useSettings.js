import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { settingsApi } from '../services';

// Query keys factory
export const settingsKeys = {
  all: ['settings'],
  profile: () => [...settingsKeys.all, 'profile'],
  appSettings: () => [...settingsKeys.all, 'appSettings'],
};

// Get admin profile
export function useProfile() {
  return useQuery({
    queryKey: settingsKeys.profile(),
    queryFn: settingsApi.getProfile,
  });
}

// Update admin profile
export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: settingsApi.updateProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.profile() });
    },
  });
}

// Change password
export function useChangePassword() {
  return useMutation({
    mutationFn: settingsApi.changePassword,
  });
}

// Get app settings
export function useAppSettings() {
  return useQuery({
    queryKey: settingsKeys.appSettings(),
    queryFn: settingsApi.getAppSettings,
  });
}

// Update app settings
export function useUpdateAppSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...data }) => settingsApi.updateAppSettings(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.appSettings() });
    },
  });
}
