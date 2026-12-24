import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, CheckCircle } from 'lucide-react';
import { AuthLayout } from '@/layouts';
import { Button, Input } from '@/shared/components/ui';
import { useForgotPassword } from './hooks';
import { ROUTES } from '@/config/routes';
import logo from '@/assets/images/logo.png';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const { mutate: forgotPassword, isPending, error } = useForgotPassword();

  const handleSubmit = (e) => {
    e.preventDefault();
    forgotPassword(email, {
      onSuccess: (response) => {
        if (response.code === 200) {
          setIsSubmitted(true);
        }
      },
    });
  };

  const isFormValid = email.trim() !== '' && email.includes('@');

  // Success state - email sent
  if (isSubmitted) {
    return (
      <AuthLayout>
        <div className="w-full max-w-[430px] bg-card border border-border rounded-3xl shadow-lg p-6 pb-8 flex flex-col items-center gap-7">
          {/* Logo */}
          <div className="w-[140px] h-[104px] flex items-center justify-center">
            <img src={logo} alt="Logo" className="w-full h-full object-contain" />
          </div>

          {/* Success Content */}
          <div className="w-full flex flex-col items-center gap-6">
            {/* Success Icon */}
            <div className="w-20 h-20 rounded-full bg-success/10 flex items-center justify-center">
              <CheckCircle className="w-10 h-10 text-success" />
            </div>

            {/* Header */}
            <div className="w-full flex flex-col items-center gap-3 text-center">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                Check Your Email
              </h1>
              <p className="text-sm text-muted-foreground">
                We've sent a password reset link to
              </p>
              <p className="text-sm font-medium text-foreground">
                {email}
              </p>
            </div>

            {/* Info */}
            <div className="w-full p-4 rounded-lg bg-muted/50 border border-border">
              <p className="text-xs text-muted-foreground text-center">
                Didn't receive the email? Check your spam folder or try again with a different email address.
              </p>
            </div>

            {/* Back to Login */}
            <Link
              to={ROUTES.LOGIN}
              className="w-full"
            >
              <Button
                variant="outline"
                size="xl"
                rounded="full"
                className="w-full"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Login
              </Button>
            </Link>
          </div>
        </div>
      </AuthLayout>
    );
  }

  // Form state - enter email
  return (
    <AuthLayout>
      <div className="w-full max-w-[430px] bg-card border border-border rounded-3xl shadow-lg p-6 pb-8 flex flex-col items-center gap-7">
        {/* Logo */}
        <div className="w-[140px] h-[104px] flex items-center justify-center">
          <img src={logo} alt="Logo" className="w-full h-full object-contain" />
        </div>

        {/* Forgot Password Content */}
        <div className="w-full flex flex-col items-center gap-6">
          {/* Icon */}
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
            <Mail className="w-8 h-8 text-primary" />
          </div>

          {/* Header */}
          <div className="w-full flex flex-col items-center gap-2 text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Forgot Password?
            </h1>
            <p className="text-sm text-muted-foreground">
              No worries, we'll send you reset instructions.
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="w-full p-3 rounded-lg bg-destructive/10 border border-destructive/20">
              <p className="text-sm text-destructive text-center">
                {error.response?.data?.message || 'Failed to send reset email. Please try again.'}
              </p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
            {/* Email Field */}
            <Input
              id="email"
              type="email"
              label="Email Address"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isPending}
            />

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={!isFormValid || isPending}
              size="xl"
              rounded="full"
              className="w-full"
            >
              {isPending ? 'Sending...' : 'Reset Password'}
            </Button>

            {/* Back to Login */}
            <Link
              to={ROUTES.LOGIN}
              className="flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Login
            </Link>
          </form>
        </div>
      </div>
    </AuthLayout>
  );
}
