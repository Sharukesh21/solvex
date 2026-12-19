'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';

const BACKEND = process.env.NEXT_PUBLIC_API_URL || '';

const OAUTH_PROVIDERS = [
  {
    key: 'google',
    label: 'Continue with Google',
    href: `${BACKEND}/api/auth/login/google`,
    icon: (
      <svg viewBox="0 0 48 48" className="w-5 h-5 flex-shrink-0">
        <path fill="#4285F4" d="M46.145 24.504c0-1.6-.145-3.14-.415-4.62H24v8.735h12.44c-.537 2.887-2.17 5.333-4.63 6.973v5.8h7.496c4.388-4.04 6.839-9.995 6.839-16.888z"/>
        <path fill="#34A853" d="M24 47c6.24 0 11.47-2.07 15.293-5.608l-7.496-5.8c-2.074 1.39-4.728 2.212-7.797 2.212-5.994 0-11.075-4.049-12.887-9.49H3.414v5.988C7.22 42.98 15.03 47 24 47z"/>
        <path fill="#FBBC05" d="M11.113 28.314A13.95 13.95 0 0 1 10.6 24c0-1.496.258-2.95.513-4.314V13.7H3.414A22.98 22.98 0 0 0 1 24c0 3.71.887 7.22 2.414 10.3l7.699-5.986z"/>
        <path fill="#EA4335" d="M24 10.196c3.378 0 6.41 1.162 8.797 3.44l6.597-6.597C35.466 3.333 30.236 1 24 1 15.03 1 7.22 5.02 3.414 13.7l7.699 5.986C12.925 14.245 18.006 10.196 24 10.196z"/>
      </svg>
    ),
    bg: '#ffffff',
    color: '#383139',
    border: 'rgba(56, 49, 57, 0.12)',
    shadow: '0 4px 14px rgba(56, 49, 57, 0.08), inset 0 1px 0 rgba(255,255,255,0.8)',
  },
  {
    key: 'microsoft',
    label: 'Continue with Microsoft',
    href: `${BACKEND}/api/auth/login/microsoft`,
    icon: (
      <svg viewBox="0 0 23 23" className="w-5 h-5 flex-shrink-0">
        <rect x="1" y="1" width="10" height="10" fill="#f25022"/>
        <rect x="12" y="1" width="10" height="10" fill="#7fba00"/>
        <rect x="1" y="12" width="10" height="10" fill="#00a4ef"/>
        <rect x="12" y="12" width="10" height="10" fill="#ffb900"/>
      </svg>
    ),
    bg: '#ffffff',
    color: '#383139',
    border: 'rgba(56, 49, 57, 0.12)',
    shadow: '0 4px 14px rgba(56, 49, 57, 0.08), inset 0 1px 0 rgba(255,255,255,0.8)',
  },
  {
    key: 'github',
    label: 'Continue with GitHub',
    href: `${BACKEND}/api/auth/login/github`,
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 flex-shrink-0" fill="currentColor">
        <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.335-1.755-1.335-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
      </svg>
    ),
    bg: '#2b262d',
    color: '#ffffff',
    border: 'rgba(56, 49, 57, 0.25)',
    shadow: '0 4px 14px rgba(43, 38, 45, 0.25), inset 0 1px 0 rgba(255,255,255,0.15)',
  },
];

function LoginPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const errorParam = searchParams.get('error');
  const authLogin = useAuthStore((s) => s.login);

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Registration specific fields
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [studentClass, setStudentClass] = useState<number>(10);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(errorParam ? decodeURIComponent(errorParam) : '');

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (!identifier.trim() || !password) {
      setErrorMessage('Please enter both username/email and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${BACKEND}/api/auth/login-json`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Incorrect credentials');
      }

      if (data.access_token) {
        localStorage.setItem('token', data.access_token);
        localStorage.setItem('auth_token', data.access_token);
        document.cookie = `access_token=${data.access_token}; path=/; max-age=86400; SameSite=Lax`;
        if (data.user) {
          localStorage.setItem('user', JSON.stringify(data.user));
          localStorage.setItem('user_role', data.user.role);
          document.cookie = `user_role=${data.user.role}; path=/; max-age=86400; SameSite=Lax`;
          authLogin(data.user, data.access_token);
        } else {
          authLogin(
            {
              id: 'user',
              email: identifier.includes('@') ? identifier : `${identifier}@gmail.com`,
              username: identifier,
              full_name: identifier,
              role: 'student',
              is_onboarded: true,
            },
            data.access_token
          );
        }
        router.push('/dashboard');
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Login failed. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email.trim() || !password || !username.trim()) {
      setErrorMessage('Please fill in username, email, and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${BACKEND}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          username: username.trim().toLowerCase(),
          password,
          full_name: fullName.trim() || username.trim(),
          role: role,
          student_class: role === 'student' ? studentClass : null,
          board: 'Tamil Nadu State Board',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Registration failed');
      }

      if (data.access_token) {
        localStorage.setItem('token', data.access_token);
        localStorage.setItem('auth_token', data.access_token);
        document.cookie = `access_token=${data.access_token}; path=/; max-age=86400; SameSite=Lax`;
        if (data.user) {
          localStorage.setItem('user', JSON.stringify(data.user));
          localStorage.setItem('user_role', data.user.role);
          document.cookie = `user_role=${data.user.role}; path=/; max-age=86400; SameSite=Lax`;
          authLogin(data.user, data.access_token);
        } else {
          authLogin(
            {
              id: 'user',
              email: identifier.includes('@') ? identifier : `${identifier}@gmail.com`,
              username: identifier,
              full_name: identifier,
              role: 'student',
              is_onboarded: true,
            },
            data.access_token
          );
        }
        router.push('/dashboard');
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Account creation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col justify-center items-center px-4 py-10 relative overflow-hidden"
      style={{
        background: 'var(--dp-color-ground, #f1f2fa)',
        fontFamily: 'var(--dp-typography-face, "Instrument Sans", sans-serif)',
        color: 'var(--dp-color-ink, #383139)',
      }}
    >
      {/* Claymorphism Ambient Backdrop Blobs */}
      <div aria-hidden className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute -top-24 -left-24 w-96 h-96 opacity-60"
          style={{
            background: 'radial-gradient(circle, #f6a3ca 0%, rgba(246,163,202,0) 70%)',
            filter: 'blur(50px)',
          }}
        />
        <div
          className="absolute -bottom-24 -right-24 w-96 h-96 opacity-50"
          style={{
            background: 'radial-gradient(circle, #ded0f9 0%, rgba(222,208,249,0) 70%)',
            filter: 'blur(50px)',
          }}
        />
        <div
          className="absolute top-1/2 left-10 w-72 h-72 opacity-40"
          style={{
            background: 'radial-gradient(circle, #c0efdc 0%, rgba(192,239,220,0) 70%)',
            filter: 'blur(60px)',
          }}
        />
      </div>

      {/* Brand Header */}
      <div className="text-center mb-6 z-10 flex flex-col items-center">
        <img
          src="/login-onboarding-badge.svg"
          alt="EV Platform Logo"
          className="w-16 h-16 object-contain mb-3 drop-shadow-md rounded-2xl"
        />
        <h1
          className="text-2xl font-black tracking-tight"
          style={{ color: 'var(--dp-color-ink, #383139)' }}
        >
          {mode === 'signin' ? 'Sign in to PhysicsAI Platform' : 'Create your EV Account'}
        </h1>
        <p
          className="text-xs font-medium mt-1"
          style={{ color: 'var(--dp-color-ink-secondary, #48404b)' }}
        >
          {mode === 'signin'
            ? 'Unified State Board & Competitive Physics Bench'
            : 'Access interactive physics labs, derivations, and practice'}
        </p>
      </div>

      {/* Main Clay Card */}
      <div className="w-full max-w-[390px] z-10">
        <div
          className="p-7 sm:p-8 space-y-5"
          style={{
            background: 'var(--dp-color-surface, #fffdf7)',
            borderRadius: '36px',
            border: '1px solid rgba(255, 255, 255, 0.8)',
            boxShadow:
              '0 24px 60px -12px rgba(56, 49, 57, 0.14), 0 8px 24px -4px rgba(56, 49, 57, 0.08), inset 0 2px 3px rgba(255, 255, 255, 0.9)',
          }}
        >
          {/* Error Banner */}
          {errorMessage && (
            <div
              className="px-3.5 py-2.5 rounded-2xl text-xs font-semibold flex items-center gap-2"
              style={{
                background: '#ffebee',
                border: '1px solid #ffcdd2',
                color: '#c62828',
              }}
            >
              <span>✕</span>
              <span>{errorMessage}</span>
            </div>
          )}

          {mode === 'signin' ? (
            /* Sign In Form */
            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label
                  className="block text-xs font-bold mb-1.5"
                  style={{ color: 'var(--dp-color-ink, #383139)' }}
                >
                  Username or email address
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@example.com or username"
                  autoFocus
                  required
                  className="w-full px-4 py-3 rounded-2xl text-xs font-medium outline-none transition-all"
                  style={{
                    background: '#f8f9fd',
                    border: '1.5px solid rgba(56, 49, 57, 0.10)',
                    color: '#383139',
                    boxShadow: 'inset 0 2px 4px rgba(56,49,57,0.05)',
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = 'var(--dp-color-accent, #f6a3ca)';
                    e.target.style.background = '#ffffff';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(56, 49, 57, 0.10)';
                    e.target.style.background = '#f8f9fd';
                  }}
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label
                    className="block text-xs font-bold"
                    style={{ color: 'var(--dp-color-ink, #383139)' }}
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      alert('Password reset: please contact your administrator at kesh58172@gmail.com')
                    }
                    className="text-xs font-semibold hover:underline"
                    style={{ color: '#d05988' }}
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full px-4 py-3 rounded-2xl text-xs font-medium outline-none transition-all"
                  style={{
                    background: '#f8f9fd',
                    border: '1.5px solid rgba(56, 49, 57, 0.10)',
                    color: '#383139',
                    boxShadow: 'inset 0 2px 4px rgba(56,49,57,0.05)',
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = 'var(--dp-color-accent, #f6a3ca)';
                    e.target.style.background = '#ffffff';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(56, 49, 57, 0.10)';
                    e.target.style.background = '#f8f9fd';
                  }}
                />
              </div>

              {/* Claymorphism Sign In Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-2xl font-bold text-xs tracking-wide transition-all active:scale-[0.98] disabled:opacity-50"
                style={{
                  background: 'linear-gradient(180deg, #f7abc9 0%, #eb77a5 100%)',
                  color: '#383139',
                  boxShadow:
                    '0 8px 20px -4px rgba(235, 119, 165, 0.5), inset 0 2px 3px rgba(255,255,255,0.7), inset 0 -2px 3px rgba(56,49,57,0.1)',
                  border: '1px solid rgba(255,255,255,0.5)',
                }}
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          ) : (
            /* Sign Up / Registration Form */
            <form onSubmit={handleSignUp} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: '#383139' }}>
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Sharukesh"
                  required
                  className="w-full px-3.5 py-2.5 rounded-2xl text-xs font-medium outline-none"
                  style={{
                    background: '#f8f9fd',
                    border: '1.5px solid rgba(56, 49, 57, 0.10)',
                    color: '#383139',
                    boxShadow: 'inset 0 2px 4px rgba(56,49,57,0.05)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: '#383139' }}>
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. sharukesh21"
                  required
                  className="w-full px-3.5 py-2.5 rounded-2xl text-xs font-medium outline-none"
                  style={{
                    background: '#f8f9fd',
                    border: '1.5px solid rgba(56, 49, 57, 0.10)',
                    color: '#383139',
                    boxShadow: 'inset 0 2px 4px rgba(56,49,57,0.05)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: '#383139' }}>
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. student@gmail.com"
                  required
                  className="w-full px-3.5 py-2.5 rounded-2xl text-xs font-medium outline-none"
                  style={{
                    background: '#f8f9fd',
                    border: '1.5px solid rgba(56, 49, 57, 0.10)',
                    color: '#383139',
                    boxShadow: 'inset 0 2px 4px rgba(56,49,57,0.05)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: '#383139' }}>
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  required
                  minLength={6}
                  className="w-full px-3.5 py-2.5 rounded-2xl text-xs font-medium outline-none"
                  style={{
                    background: '#f8f9fd',
                    border: '1.5px solid rgba(56, 49, 57, 0.10)',
                    color: '#383139',
                    boxShadow: 'inset 0 2px 4px rgba(56,49,57,0.05)',
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                <div>
                  <label className="block text-xs font-bold mb-1" style={{ color: '#383139' }}>
                    Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as 'student' | 'teacher')}
                    className="w-full px-3 py-2 rounded-2xl text-xs font-medium outline-none"
                    style={{
                      background: '#f8f9fd',
                      border: '1.5px solid rgba(56, 49, 57, 0.10)',
                      color: '#383139',
                    }}
                  >
                    <option value="student">Student</option>
                    <option value="teacher">Teacher</option>
                  </select>
                </div>

                {role === 'student' && (
                  <div>
                    <label className="block text-xs font-bold mb-1" style={{ color: '#383139' }}>
                      Class
                    </label>
                    <select
                      value={studentClass}
                      onChange={(e) => setStudentClass(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-2xl text-xs font-medium outline-none"
                      style={{
                        background: '#f8f9fd',
                        border: '1.5px solid rgba(56, 49, 57, 0.10)',
                        color: '#383139',
                      }}
                    >
                      {[6, 7, 8, 9, 10, 11, 12].map((c) => (
                        <option key={c} value={c}>
                          Class {c}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3 rounded-2xl font-bold text-xs tracking-wide transition-all active:scale-[0.98] disabled:opacity-50"
                style={{
                  background: 'linear-gradient(180deg, #c0efdc 0%, #a2e2c8 100%)',
                  color: '#383139',
                  boxShadow:
                    '0 8px 20px -4px rgba(162, 226, 200, 0.6), inset 0 2px 3px rgba(255,255,255,0.7), inset 0 -2px 3px rgba(56,49,57,0.1)',
                  border: '1px solid rgba(255,255,255,0.5)',
                }}
              >
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </form>
          )}

          {/* Clay Divider */}
          <div className="relative my-3">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t" style={{ borderColor: 'rgba(56,49,57,0.10)' }} />
            </div>
            <div className="relative flex justify-center text-[11px] font-bold uppercase tracking-wider">
              <span
                className="px-3 py-0.5 rounded-full"
                style={{
                  background: 'var(--dp-color-surface, #fffdf7)',
                  color: 'var(--dp-color-ink-secondary, #48404b)',
                }}
              >
                or
              </span>
            </div>
          </div>

          {/* Social OAuth Buttons (Google, Microsoft, GitHub) */}
          <div className="space-y-2.5">
            {OAUTH_PROVIDERS.map((provider) => (
              <a
                key={provider.key}
                href={provider.href}
                className="flex items-center justify-center gap-3 w-full py-2.5 px-4 rounded-2xl text-xs font-bold transition-all active:scale-[0.98] hover:opacity-95"
                style={{
                  background: provider.bg,
                  color: provider.color,
                  border: `1px solid ${provider.border}`,
                  boxShadow: provider.shadow,
                  textDecoration: 'none',
                }}
              >
                {provider.icon}
                <span>{provider.label}</span>
              </a>
            ))}
          </div>
        </div>

        {/* Toggle Mode Clay Pill */}
        <div
          className="mt-4 p-3.5 rounded-3xl text-center text-xs font-medium"
          style={{
            background: 'var(--dp-color-surface, #fffdf7)',
            border: '1px solid rgba(255, 255, 255, 0.8)',
            boxShadow: '0 8px 20px -4px rgba(56, 49, 57, 0.08)',
            color: 'var(--dp-color-ink, #383139)',
          }}
        >
          {mode === 'signin' ? (
            <span>
              New to EV?{' '}
              <button
                type="button"
                onClick={() => {
                  setErrorMessage('');
                  setMode('signup');
                }}
                className="font-bold underline ml-1 hover:opacity-80"
                style={{ color: '#d05988' }}
              >
                Create an account
              </button>
            </span>
          ) : (
            <span>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setErrorMessage('');
                  setMode('signin');
                }}
                className="font-bold underline ml-1 hover:opacity-80"
                style={{ color: '#d05988' }}
              >
                Sign in
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh]" />}>
      <LoginPageInner />
    </Suspense>
  );
}
