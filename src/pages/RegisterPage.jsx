import { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, User, Wallet } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../hooks/useAuth';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/;

export function RegisterPage() {
  const { isAuthenticated, isLoading, register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isLoading && isAuthenticated) {
    return <Navigate to="/groups" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!trimmedName || trimmedName.length < 2) {
      setError('Full name is required and must be at least 2 characters.');
      return;
    }
    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!PASSWORD_COMPLEXITY_REGEX.test(password)) {
      setError(
        'Password must be at least 8 characters and include uppercase, lowercase, and a number.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await register({ name: trimmedName, email: normalizedEmail, password });
      navigate('/groups', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleCredential = async (credential) => {
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      await loginWithGoogle(credential);
      navigate('/groups', { replace: true });
    } catch (err) {
      setError(err.message || 'Google Sign-Up failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-center overflow-x-clip bg-gradient-to-br from-[#F3E6D3] via-[#EAD4B4] to-[#E2C29B] px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-24 -left-20 h-96 w-96 rounded-full bg-orange-500/35 blur-3xl" />
        <div className="absolute top-1/4 -right-24 h-[28rem] w-[28rem] rounded-full bg-amber-400/45 blur-3xl" />
        <div className="absolute -bottom-24 left-1/4 h-96 w-96 rounded-full bg-rose-400/30 blur-3xl" />
        <div className="absolute bottom-10 right-1/4 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
      </div>

      <main className="relative z-10 mx-auto w-full max-w-md animate-fade-slide-up">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-md shadow-orange-600/25">
            <Wallet className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">
            Split<span className="text-orange-600">Easy</span>
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Create an account to organize private expense groups.
          </p>
        </div>

        <Card>
          <CardHeader className="border-b border-stone-200/60 pb-4">
            <CardTitle>Create your account</CardTitle>
            <CardDescription>
              Start tracking shared expenses with clear balances and settlements.
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-5 space-y-4">
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="relative">
                <Input
                  label="Full Name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter your full name"
                  inputClassName="pl-10"
                  maxLength={60}
                />
                <User
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-orange-600"
                />
              </div>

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
                  placeholder="Enter your email"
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
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Min 8 chars, upper, lower & number"
                  helperText="At least 8 characters with uppercase, lowercase, and a number."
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
                {submitting ? 'Creating account...' : 'Create Account'}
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
              text="signup_with"
            />

            <p className="text-center text-xs text-stone-600 pt-1">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-blue-600 hover:text-blue-700 underline-offset-2 hover:underline"
              >
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
