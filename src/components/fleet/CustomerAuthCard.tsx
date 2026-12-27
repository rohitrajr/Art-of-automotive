import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, LogIn, UserPlus } from 'lucide-react';
import { useAuthFleet } from '../../context/AuthFleetContext';

type AuthMode = 'login' | 'register' | 'reset';

interface CustomerAuthCardProps {
  compact?: boolean;
  heading?: string;
  subheading?: string;
}

const USERNAME_RE = /^[a-zA-Z0-9._-]{3,24}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const CustomerAuthCard: React.FC<CustomerAuthCardProps> = ({
  compact = false,
  heading = 'Customer Account',
  subheading = 'Sign in with your username and password to submit and manage booking requests.',
}) => {
  const {
    serverAuthConfigured,
    serverAuthMessage,
    authBusy,
    authError,
    clearAuthError,
    loginCustomer,
    registerCustomer,
    requestPasswordReset,
  } = useAuthFleet();

  const [mode, setMode] = useState<AuthMode>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setLocalError(null);
    setResetNotice(null);
    setPassword('');
    setConfirmPassword('');
    clearAuthError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setResetNotice(null);
    clearAuthError();

    const trimmedUser = username.trim();

    if (mode === 'login') {
      if (!trimmedUser || !password) {
        setLocalError('Please enter both your username and password.');
        return;
      }
      await loginCustomer({ username: trimmedUser, password });
      setPassword('');
      return;
    }

    if (mode === 'register') {
      if (!USERNAME_RE.test(trimmedUser)) {
        setLocalError(
          'Username must be 3–24 characters using letters, numbers, dots, underscores, or hyphens.'
        );
        return;
      }
      if (!EMAIL_RE.test(email.trim())) {
        setLocalError('Please enter a valid recovery email address.');
        return;
      }
      if (password.length < 8) {
        setLocalError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setLocalError('Password and confirm password do not match.');
        return;
      }
      await registerCustomer({
        username: trimmedUser,
        email: email.trim(),
        password,
        confirmPassword,
      });
      setPassword('');
      setConfirmPassword('');
      return;
    }

    // Forgot password mode — server always responds identically whether or not account exists
    try {
      const message = await requestPasswordReset(trimmedUser);
      setResetNotice(message);
    } catch {
      // authError already populated by context
    }
  };

  const displayedError = localError || authError;

  return (
    <div
      className={`rounded-2xl border border-[#111111]/12 bg-[#FAF8F4] text-[#111111] ${
        compact ? 'p-4 space-y-3.5' : 'p-6 sm:p-8 max-w-md mx-auto space-y-5 bg-white shadow-sm'
      }`}
    >
      <div className={compact ? 'space-y-0.5' : 'text-center space-y-1'}>
        <h3 className={`font-display font-bold text-[#111111] ${compact ? 'text-base' : 'text-xl'}`}>
          {heading}
        </h3>
        <p className={`text-[#5C5852] ${compact ? 'text-xs' : 'text-sm'}`}>{subheading}</p>
      </div>

      {!serverAuthConfigured && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-amber-400 bg-amber-50 p-3 text-xs text-amber-900 leading-relaxed"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            {serverAuthMessage ||
              'Add FIREBASE_SERVICE_ACCOUNT_KEY to server secrets to enable username registration, login, and password reset.'}
          </span>
        </div>
      )}

      {/* Mode Switcher */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EDE8DF] border border-[#111111]/8">
        <button
          type="button"
          onClick={() => switchMode('login')}
          className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            mode === 'login'
              ? 'bg-[#111111] text-white'
              : 'text-[#5C5852] hover:text-[#111111]'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => switchMode('register')}
          className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            mode === 'register'
              ? 'bg-[#111111] text-white'
              : 'text-[#5C5852] hover:text-[#111111]'
          }`}
        >
          Register
        </button>
        <button
          type="button"
          onClick={() => switchMode('reset')}
          className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            mode === 'reset'
              ? 'bg-[#111111] text-white'
              : 'text-[#5C5852] hover:text-[#111111]'
          }`}
        >
          Forgot
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-[#3F3B36]">Username</span>
          <input
            type="text"
            autoComplete="username"
            required
            maxLength={24}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="e.g. alex.racer"
            className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-white border border-[#111111]/15 focus:border-[#F45116] text-sm text-[#111111] outline-none"
          />
        </label>

        {mode === 'register' && (
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#3F3B36]">
              Recovery Email
            </span>
            <input
              type="email"
              autoComplete="email"
              required
              maxLength={180}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Used only for password resets and booking updates"
              className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-white border border-[#111111]/15 focus:border-[#F45116] text-sm text-[#111111] outline-none"
            />
          </label>
        )}

        {(mode === 'login' || mode === 'register') && (
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#3F3B36]">
              Password {mode === 'register' ? '(8+ characters)' : ''}
            </span>
            <input
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={mode === 'register' ? 8 : 1}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'}
              className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-white border border-[#111111]/15 focus:border-[#F45116] text-sm text-[#111111] outline-none"
            />
          </label>
        )}

        {mode === 'register' && (
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#3F3B36]">Confirm Password</span>
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={128}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-white border border-[#111111]/15 focus:border-[#F45116] text-sm text-[#111111] outline-none"
            />
          </label>
        )}

        {mode === 'reset' && (
          <p className="text-xs text-[#5C5852] leading-relaxed">
            Enter your username and we will send a password reset link to the email address
            registered on that account.
          </p>
        )}

        {resetNotice && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-900"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{resetNotice}</span>
          </div>
        )}

        {displayedError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-3 py-2.5 text-xs text-red-800"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{displayedError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={authBusy}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-[#F45116] hover:bg-[#d9410b] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
        >
          {mode === 'login' && (
            <>
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>{authBusy ? 'Signing in...' : 'Sign In'}</span>
            </>
          )}
          {mode === 'register' && (
            <>
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <span>{authBusy ? 'Creating account...' : 'Create Account'}</span>
            </>
          )}
          {mode === 'reset' && (
            <>
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              <span>{authBusy ? 'Sending...' : 'Send Reset Link'}</span>
            </>
          )}
        </button>

        {mode === 'login' && (
          <div className="text-center pt-0.5">
            <button
              type="button"
              onClick={() => switchMode('reset')}
              className="text-xs font-medium text-[#5C5852] hover:text-[#F45116] underline-offset-2 hover:underline cursor-pointer"
            >
              Forgot your password?
            </button>
          </div>
        )}
      </form>
    </div>
  );
};
