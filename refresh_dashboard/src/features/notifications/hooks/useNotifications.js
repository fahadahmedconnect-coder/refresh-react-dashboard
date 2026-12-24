import { useMutation } from '@tanstack/react-query';
import { notificationApi } from '../services';

// Send notification mutation
export function useSendNotification() {
  return useMutation({
    mutationFn: notificationApi.sendNotification,
  });
}
