import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AppRoute } from '../components/layout/AppShell.tsx';
import { Button, Input, Label, Surface } from '../components/ui/Primitives.tsx';
import { useBoardMate } from '../context/BoardMateContext.tsx';

interface AuthPageProps {
  modeType: 'login' | 'register';
  navigate: (to: AppRoute) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ modeType, navigate }) => {
  const { register, login, loginWithGoogle, enterDemoMode } = useBoardMate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (modeType === 'register' && name.trim().length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 8 && modeType === 'register') {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
      if (modeType === 'register') {
        const ok = await register({ name: name.trim(), email: email.trim(), password, timezone: tz });
        if (ok) navigate('/onboarding');
      } else {
        const ok = await login({ email: email.trim(), password });
        if (ok) navigate('/dashboard');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setSubmitting(true);
    try {
      const ok = await loginWithGoogle();
      if (ok) navigate('/dashboard');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = () => {
    enterDemoMode();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0A0A] flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-[#0A0A0A] dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to BoardMate
        </button>

        <Surface className="p-6 sm:p-8">
          <div className="mb-6">
            <div className="font-display text-xl font-bold text-[#0A0A0A] dark:text-white">
              {modeType === 'register' ? 'Create your student account' : 'Sign in to BoardMate'}
            </div>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              {modeType === 'register'
                ? 'Save your board timetable, syllabus chapters, and study progress permanently.'
                : 'Access your synced examinations, chapters, and daily study plan.'}
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-900 px-3.5 py-2.5 text-xs text-[#0A0A0A] dark:text-white">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {modeType === 'register' && (
              <div>
                <Label htmlFor="auth-name">Full Name</Label>
                <Input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  placeholder="e.g. Ananya Verma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div>
              <Label htmlFor="auth-email">Email Address</Label>
              <Input
                id="auth-email"
                type="email"
                autoComplete="email"
                placeholder="student@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <Label htmlFor="auth-password">Password</Label>
              <Input
                id="auth-password"
                type="password"
                autoComplete={modeType === 'register' ? 'new-password' : 'current-password'}
                placeholder={modeType === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting
                ? 'Please wait...'
                : modeType === 'register'
                  ? 'Create Account & Continue'
                  : 'Sign In'}
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-neutral-400">
            <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
            <span>or</span>
            <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
          </div>

          <div className="space-y-2.5">
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={handleGoogle}
              disabled={submitting}
            >
              Continue with Google
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="w-full text-xs"
              onClick={handleDemo}
              disabled={submitting}
            >
              Try Offline Demo Workspace (Local Browser Storage)
            </Button>
          </div>

          <div className="mt-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
            {modeType === 'register' ? (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="font-medium text-[#0A0A0A] dark:text-white underline underline-offset-4 cursor-pointer"
                >
                  Sign in
                </button>
              </>
            ) : (
              <>
                New to BoardMate?{' '}
                <button
                  type="button"
                  onClick={() => navigate('/register')}
                  className="font-medium text-[#0A0A0A] dark:text-white underline underline-offset-4 cursor-pointer"
                >
                  Create an account
                </button>
              </>
            )}
          </div>
        </Surface>
      </div>
    </div>
  );
};
