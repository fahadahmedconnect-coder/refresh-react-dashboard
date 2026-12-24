import { useMutation } from '@tanstack/react-query';
import { authApi } from '../services';

export function useForgotPassword() {
  return useMutation({
    mutationFn: authApi.forgotPassword,
  });
}
