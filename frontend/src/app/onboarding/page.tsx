'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { authApi } from '@/api/auth';

export default function OnboardingPage() {
  const router = useRouter();
  const { user, isAuthenticated, updateUser } = useAuthStore();

  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [studentClass, setStudentClass] = useState<number>(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // If not logged in, send back to login
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }

    // Pre-fill name if provider supplied one
    if (user?.full_name) {
      setFullName(user.full_name);
    }

    // If user has already completed onboarding, redirect to appropriate dashboard
    if (user?.is_onboarded) {
      if (user.role === 'teacher') router.replace('/teacher-dashboard');
      else if (user.role === 'admin') router.replace('/admin-dashboard');
      else router.replace('/dashboard');
    }
  }, [isAuthenticated, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const updatedUser = await authApi.completeOnboarding({
        full_name: fullName.trim(),
        role,
        student_class: role === 'student' ? Number(studentClass) : undefined,
      });

      // Update local Zustand store
      updateUser(updatedUser);

      // Route to chosen role's dashboard
      if (role === 'teacher') {
        router.replace('/teacher-dashboard');
      } else {
        router.replace('/dashboard');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to complete profile. Role may already be locked.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col justify-center items-center px-4 relative overflow-hidden py-10"
      style={{ background: 'var(--dp-color-ground)', fontFamily: 'var(--dp-typography-face)' }}
    >
      {/* Decorative background blobs */}
      <div aria-hidden className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute -top-24 -left-24 w-80 h-80 opacity-70"
          style={{
            background: 'var(--dp-color-surface-support)',
            borderRadius: '50%',
            filter: 'blur(65px)',
          }}
        />
        <div
          className="absolute -bottom-20 -right-20 w-96 h-96 opacity-60"
          style={{
            background: 'var(--dp-color-surface-compare)',
            borderRadius: '50%',
            filter: 'blur(75px)',
          }}
        />
      </div>

      <div className="relative z-10 w-full max-w-lg">
        <div
          className="p-8 sm:p-10 space-y-6"
          style={{
            background: 'var(--dp-color-surface)',
            borderRadius: 'var(--dp-radius-tray)',
            boxShadow:
              '0 20px 60px -10px rgba(56,49,57,0.18), 0 4px 16px -4px rgba(56,49,57,0.10)',
          }}
        >
          {/* Header */}
          <div className="text-center space-y-2 flex flex-col items-center">
            <img
              src="/login-onboarding-badge.svg"
              alt="EV Platform Logo"
              className="w-14 h-14 object-contain mb-1 drop-shadow-md rounded-2xl"
            />
            <h1 className="text-2xl font-black tracking-tight" style={{ color: 'var(--dp-color-ink)' }}>
              Complete Your Academic Profile
            </h1>
            <p className="text-xs" style={{ color: 'var(--dp-color-ink-secondary)' }}>
              Connected via <span className="font-semibold">{user?.email}</span>
            </p>
          </div>

          {/* Strict Role Lock Warning Banner */}
          <div
            className="flex items-start gap-2.5 p-3.5 rounded-2xl text-xs"
            style={{
              background: 'rgba(255, 180, 80, 0.18)',
              border: '1px solid rgba(220, 140, 40, 0.35)',
              color: 'var(--dp-color-ink)',
            }}
          >
            <span className="text-base leading-none mt-0.5">⚠️</span>
            <div>
              <p className="font-bold">Permanent Role Lock</p>
              <p className="mt-0.5 opacity-90">
                You can only select your role <strong>once</strong>. After saving, this account is permanently bound to this role and cannot be changed.
              </p>
            </div>
          </div>

          {/* Error display */}
          {error && (
            <div
              className="p-3 text-xs font-medium rounded-xl flex items-center gap-2"
              style={{ background: 'var(--dp-color-surface-warm)', color: 'var(--dp-color-ink)' }}
            >
              <span>✕</span>
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Display Name Input */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold tracking-wide" htmlFor="name-input">
                Full Display Name
              </label>
              <input
                id="name-input"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Dr. Ramesh Kumar / Siva"
                className="w-full clay-input text-sm"
                style={{ padding: '0.75rem 1rem' }}
              />
            </div>

            {/* Role Choice Cards */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold tracking-wide">
                Select Your Role (One-Time Choice)
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className="p-4 rounded-2xl text-left border-2 transition-all flex flex-col justify-between"
                  style={{
                    borderColor: role === 'student' ? 'var(--dp-color-ink)' : 'rgba(56,49,57,0.12)',
                    background: role === 'student' ? 'var(--dp-color-surface-support)' : 'var(--dp-color-surface)',
                    boxShadow: role === 'student' ? '0 4px 14px rgba(56,49,57,0.10)' : 'none',
                  }}
                >
                  <span className="text-2xl mb-1">🎓</span>
                  <div>
                    <p className="text-sm font-black" style={{ color: 'var(--dp-color-ink)' }}>
                      Student
                    </p>
                    <p className="text-xs opacity-75 mt-0.5">
                      Access AI tutor, virtual labs, derivations &amp; quizzes.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setRole('teacher')}
                  className="p-4 rounded-2xl text-left border-2 transition-all flex flex-col justify-between"
                  style={{
                    borderColor: role === 'teacher' ? 'var(--dp-color-ink)' : 'rgba(56,49,57,0.12)',
                    background: role === 'teacher' ? 'var(--dp-color-accent)' : 'var(--dp-color-surface)',
                    boxShadow: role === 'teacher' ? '0 4px 14px rgba(56,49,57,0.10)' : 'none',
                  }}
                >
                  <span className="text-2xl mb-1">👩‍🏫</span>
                  <div>
                    <p className="text-sm font-black" style={{ color: 'var(--dp-color-ink)' }}>
                      Teacher
                    </p>
                    <p className="text-xs opacity-75 mt-0.5">
                      Access Teacher Dashboard, student analytics &amp; lesson tools.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Class selection for students */}
            {role === 'student' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold tracking-wide" htmlFor="class-select">
                  Target Class / Standard (TN Board)
                </label>
                <select
                  id="class-select"
                  value={studentClass}
                  onChange={(e) => setStudentClass(Number(e.target.value))}
                  className="w-full clay-input text-sm"
                  style={{ padding: '0.75rem 1rem' }}
                >
                  <option value={6}>Class 6 (Science/Physics)</option>
                  <option value={7}>Class 7 (Science/Physics)</option>
                  <option value={8}>Class 8 (Science/Physics)</option>
                  <option value={9}>Class 9 (State Board)</option>
                  <option value={10}>Class 10 (SSLC State Board)</option>
                  <option value={11}>Class 11 (HSC 1st Year)</option>
                  <option value={12}>Class 12 (HSC 2nd Year)</option>
                </select>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full clay-btn mt-2"
              style={{
                padding: '0.9rem 1.5rem',
                fontSize: '0.95rem',
                fontWeight: 700,
              }}
            >
              {loading ? (
                <div className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 rounded-full animate-spin border-t-transparent" />
                  <span>Locking in Role &amp; Profile…</span>
                </div>
              ) : (
                <span>Confirm &amp; Proceed to Platform →</span>
              )}
            </button>
          </form>

          <p className="text-center text-xs opacity-60" style={{ fontSize: '11px' }}>
            EV · Tamil Nadu State Board Physics · Academic Integrity Shield
          </p>
        </div>
      </div>
    </div>
  );
}
