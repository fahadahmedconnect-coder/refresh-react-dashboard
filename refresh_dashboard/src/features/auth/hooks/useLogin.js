import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../services';
import { useAuth } from '@/shared/context';
import { ROUTES } from '@/config/routes';

export function useLogin({ onLoginSuccess } = {}) {
  const navigate = useNavigate();
  const { setUser } = useAuth();

  return useMutation({
    mutationFn: authApi.login,
    onSuccess: (response) => {
      if (response.code === 200) {
        const { api_token, ...userData } = response.data;

        // Store token and user data
        localStorage.setItem('token', api_token);
        localStorage.setItem('user', JSON.stringify(userData));

        // Update auth context
        setUser(userData);

        // If callback provided, call it and let caller handle navigation
        if (onLoginSuccess) {
          onLoginSuccess(() => navigate(ROUTES.DASHBOARD));
        } else {
          // Navigate to dashboard immediately
          navigate(ROUTES.DASHBOARD);
        }
      }
    },
    onError: (error) => {
      console.error('Login failed:', error);
    },
  });
}
