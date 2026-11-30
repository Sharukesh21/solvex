import { useAuthStore } from '@/store/authStore';
import { UserRole } from '@/types';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/**
 * useRequireRole — Redirects to /dashboard if user does not have one of the required roles.
 */
export function useRequireRole(requiredRoles: UserRole[]) {
  const { user, isAuthenticated } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated || !user) {
      router.replace('/login');
      return;
    }
    const role = (user.role || '').toUpperCase() as UserRole;
    const allowed = requiredRoles.some(r => r.toUpperCase() === role);
    if (!allowed) {
      router.replace('/dashboard');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?.role]);

  return { user, isAuthenticated };
}
