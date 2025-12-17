'use client';

import { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

import { RBACService, UserRole, Permission } from '@/core/auth/rbac.service';
import { useDI } from '@/core/di/DIContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPermission: Permission;
}

/**
 * Protected Route Component
 *
 * SECURITY NOTE: This component provides UX-ONLY authorization checks.
 * - Frontend checks are for user experience (showing/hiding UI elements)
 * - Backend MUST revalidate all permissions on every API call
 * - Never trust client-side authorization for security decisions
 *
 * Backend enforcement is required by:
 * - HIPAA §164.312(a)(1) - Access Control
 * - SOC 2 CC6.1 - Logical Access Controls
 * - ISO 27001 A.9.4.1 - Information Access Restriction
 */
export const ProtectedRoute = ({
  children,
  requiredPermission,
}: ProtectedRouteProps): JSX.Element | null => {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Use React Context for DI (lifecycle-aware)
  const rbacService = useDI(RBACService);
  // Ideally use a React Context for DI or instantiated service

  useEffect(() => {
    if (status === 'loading') return;

    if (!session) {
      router.push('/api/auth/signin');
      return;
    }

    // Mock role (in production, get from session)
    const userRole =
      (session.user as { role?: string })?.role || UserRole.DOCTOR;

    if (!rbacService.hasPermission(userRole as UserRole, requiredPermission)) {
      router.push('/unauthorized');
    }
  }, [session, status, requiredPermission, router, rbacService]);

  if (status === 'loading' || !session) {
    return <div>Loading...</div>; // Replace with proper loading spinner
  }

  return <>{children}</>;
};
