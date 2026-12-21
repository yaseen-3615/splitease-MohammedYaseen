import { useState } from 'react';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../hooks/useAuth';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  const {
    isAuthenticated,
    isLoading,
    login,
    loginWithGoogle,
    sessionMessage,
    clearSessionMessage,
  } = useAuth();
  useDocumentMeta(
    'Sign in',
    'Sign in to SplitEasy to track shared expenses, split bills evenly, and view balances.'
  );
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/groups';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isLoading && isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    clearSessionMessage();

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: normalizedEmail, password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleCredential = async (credential) => {
    if (submitting) return;
    setError('');
    clearSessionMessage();
    setSubmitting(true);
    try {
      await loginWithGoogle(credential);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Google Sign-In failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-[#FFF4E3] text-[#663B2B]">
      <main className="flex-1 mx-auto w-full max-w-md px-4 py-12 flex flex-col justify-center animate-fade-slide-up">
        <div className="mb-6">
          <Link to="/login" className="inline-block mb-5">
            <img
              src="/brand/spliteasy-logo-light.svg"
              alt="SplitEasy"
              className="h-9 w-auto"
            />
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-[#663B2B]">
            Sign in to SplitEasy
          </h1>
          <p className="mt-1.5 text-sm text-[#663B2B]/80">
            Track shared bills with roommates or friends and see who owes whom.
          </p>
        </div>

        <Card>
          <CardHeader className="border-b border-stone-200/60 pb-4">
            <CardTitle>Sign in to your account</CardTitle>
            <CardDescription>
              Access your private expense groups, balances, and settlements.
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-5 space-y-4">
            {sessionMessage && (
              <div
                role="status"
                className="rounded-xl border border-amber-300 bg-amber-50/90 px-3.5 py-2.5 text-xs font-medium text-amber-900"
              >
                {sessionMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="relative">
                <Input
                  label="Email Address"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  inputClassName="pl-10"
                />
                <Mail
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-orange-600"
                />
              </div>

              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  inputClassName="pl-10 pr-10"
                />
                <Lock
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-orange-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-[34px] rounded-lg p-1 text-stone-500 hover:text-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {error}
                </div>
              )}

              <Button type="submit" size="lg" disabled={submitting} className="w-full">
                {submitting ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>

            <div className="flex items-center gap-3 py-1" aria-hidden="true">
              <div className="h-px flex-1 bg-stone-300/70" />
              <span className="text-[11px] font-semibold uppercase tracking-wide text-stone-600">
                or
              </span>
              <div className="h-px flex-1 bg-stone-300/70" />
            </div>

            <GoogleSignInButton
              onCredential={handleGoogleCredential}
              onError={(msg) => setError(msg)}
              disabled={submitting}
              text="signin_with"
            />

            <p className="text-center text-xs text-stone-600 pt-1">
              New to SplitEasy?{' '}
              <Link
                to="/register"
                className="font-semibold text-blue-600 hover:text-blue-700 underline-offset-2 hover:underline"
              >
                Create an account
              </Link>
            </p>
          </CardContent>
        </Card>
      </main>
      <Footer compact />
    </div>
  );
}
