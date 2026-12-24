import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { scheduledNotificationApi } from '../services';

// Query keys factory
export const scheduledNotificationsKeys = {
  all: ['scheduledNotifications'],
  lists: () => [...scheduledNotificationsKeys.all, 'list'],
  list: (filters) => [...scheduledNotificationsKeys.lists(), filters],
};

// Get all scheduled notifications
export function useScheduledNotifications(params = {}) {
  return useQuery({
    queryKey: scheduledNotificationsKeys.list(params),
    queryFn: () => scheduledNotificationApi.getScheduledNotifications(params),
  });
}

// Create scheduled notification
export function useCreateScheduledNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: scheduledNotificationApi.createScheduledNotification,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: scheduledNotificationsKeys.lists() });
    },
  });
}

// Delete scheduled notification
export function useDeleteScheduledNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: scheduledNotificationApi.deleteScheduledNotification,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: scheduledNotificationsKeys.lists() });
    },
  });
}
