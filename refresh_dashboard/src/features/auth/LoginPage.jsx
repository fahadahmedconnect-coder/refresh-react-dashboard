import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '@/layouts';
import { Button, Input } from '@/shared/components/ui';
import { useLogin } from './hooks';
import { ROUTES } from '@/config/routes';
import logo from '@/assets/images/logo.png';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);

  const { mutate: login, isPending, error } = useLogin({
    onLoginSuccess: (navigate) => {
      setLoginSuccess(true);
      // Wait for animation to complete before navigating
      setTimeout(() => {
        navigate();
      }, 1500);
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    login({ email, password });
  };

  const isFormValid = email.trim() !== '' && password.trim() !== '';

  // Success Splash Screen
  if (loginSuccess) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#fafafa] animate-in fade-in duration-300">
        {/* Logo */}
        <div className="w-[160px] h-[160px] animate-in fade-in zoom-in-95 duration-500">
          <img src={logo} alt="Logo" className="w-full h-full object-contain" />
        </div>

        {/* Title */}
        <h1 className="mt-6 text-xl font-semibold text-[#1a1a1a] animate-in fade-in slide-in-from-bottom-2 duration-500 delay-100">
          Welcome Back!
        </h1>

        {/* Subtitle */}
        <p className="mt-2 text-sm text-[#888] animate-in fade-in slide-in-from-bottom-2 duration-500 delay-150">
          Preparing your dashboard...
        </p>

        {/* Spinner */}
        <div className="mt-10 w-8 h-8 border-3 border-[#e5e5e5] border-t-[#1a1a1a] rounded-full animate-spin"
          style={{ borderWidth: '3px' }}
        />

        {/* Success checkmark appears after delay */}
        <div className="mt-8 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-500 delay-700">
          <CheckCircle2 className="w-5 h-5 text-green-600" />
          <span className="text-sm text-green-600 font-medium">Login successful</span>
        </div>
      </div>
    );
  }

  return (
    <AuthLayout>
      <div className="w-full max-w-[430px] bg-card border border-border rounded-3xl shadow-lg p-6 pb-8 flex flex-col items-center gap-7 animate-in fade-in slide-in-from-bottom-4 duration-500">
        {/* Logo */}
        <div className="w-[180px] h-[135px] flex items-center justify-center animate-in fade-in zoom-in-95 duration-500 delay-100">
          <img src={logo} alt="Logo" className="w-full h-full object-contain" />
        </div>

        {/* Login Content */}
        <div className="w-full flex flex-col items-center gap-6">
          {/* Header */}
          <div className="w-full flex flex-col items-center gap-2 text-center animate-in fade-in slide-in-from-bottom-2 duration-500 delay-150">
            <h1 className="text-[32px] font-semibold tracking-tight text-foreground">
              Welcome Back
            </h1>
            <p className="text-muted-foreground text-sm">
              Please sign in to access your admin dashboard
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="w-full p-3 rounded-lg bg-destructive/10 border border-destructive/20">
              <p className="text-sm text-destructive text-center">
                {error.response?.data?.message || 'Login failed. Please try again.'}
              </p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="w-full flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-2 duration-500 delay-200">
            {/* Email Field */}
            <Input
              id="email"
              type="email"
              label="Enter Your Email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isPending}
            />

            {/* Password Field */}
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              label="Enter Your Password*"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isPending}
              rightIcon={showPassword ? <Eye className="w-6 h-6" /> : <EyeOff className="w-6 h-6" />}
              onRightIconClick={() => setShowPassword(!showPassword)}
            />

            {/* Forgot Password Link */}
            <div className="w-full flex justify-end">
              <Link
                to={ROUTES.FORGOT_PASSWORD}
                className="text-sm text-primary hover:text-primary/80 transition-colors"
              >
                Forgot Password?
              </Link>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={!isFormValid || isPending}
              size="xl"
              rounded="full"
              className="mt-3 w-full"
            >
              {isPending ? 'Signing In...' : 'Sign In'}
            </Button>
          </form>
        </div>
      </div>
    </AuthLayout>
  );
}
