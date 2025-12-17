'use client';

import { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

import { RBACService, UserRole, Permission } from '@/core/auth/rbac.service';
import { useDI } from '@/core/di/DIContext';

interface PermissionGateProps {
  children: React.ReactNode;
  requiredPermission: Permission;
}

/**
 * Permission Gate Component (UX-ONLY - NOT A SECURITY BOUNDARY)
 *
 * ⚠️ CRITICAL SECURITY NOTICE ⚠️
 *
 * THIS IS NOT A SECURITY BOUNDARY. THIS IS UX-ONLY.
 *
 * Purpose:
 * - Show/hide UI elements based on user role
 * - Improve user experience by preventing unnecessary API calls
 * - Provide helpful error messages
 *
 * What This Does NOT Do:
 * - Enforce authorization (backend MUST revalidate)
 * - Prevent API access (users can bypass frontend)
 * - Provide security (client code can be modified)
 *
 * Backend Enforcement Required:
 * - Every API endpoint MUST validate permissions
 * - Never trust client-side authorization checks
 * - Use deny-by-default pattern
 *
 * Compliance:
 * - HIPAA §164.312(a)(1) - Access Control (BACKEND ENFORCED)
 * - SOC 2 CC6.1 - Logical Access Controls (BACKEND ENFORCED)
 * - ISO 27001 A.9.4.1 - Information Access Restriction (BACKEND ENFORCED)
 *
 * Example Backend Enforcement:
 *
 * ```typescript
 * // API Route Handler
 * export async function DELETE(request: Request) {
 *   const session = await getServerSession();
 *   if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 });
 *
 *   // MANDATORY: Backend revalidation
 *   const rbac = inject<RBACService>(RBACService);
 *   if (!rbac.hasPermission(session.user.role, Permission.DELETE_PATIENT)) {
 *     return Response.json({ error: 'Forbidden' }, { status: 403 });
 *   }
 *
 *   // Proceed with action
 * }
 * ```
 */
export const PermissionGate = ({
  children,
  requiredPermission,
}: PermissionGateProps): JSX.Element | null => {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Use React Context for DI (lifecycle-aware)
  const rbacService = useDI(RBACService);

  useEffect(() => {
    // UX-ONLY CHECK: Redirect if not authenticated
    if (status === 'unauthenticated') {
      router.push('/api/auth/signin');
    }
  }, [status, router]);

  // Loading state
  if (status === 'loading') {
    return <div>Loading...</div>;
  }

  // Not authenticated
  if (!session) {
    return null;
  }

  const userRole = (session.user as { role?: string })?.role as UserRole;

  // UX-ONLY CHECK: Hide UI for unauthorized users
  if (!rbacService.hasPermission(userRole, requiredPermission)) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4">
        <h2 className="text-lg font-semibold text-red-800">Access Denied</h2>
        <p className="text-red-600">
          You don&apos;t have permission to view this content.
        </p>
        <p className="mt-2 text-sm text-red-500">
          Required permission: {requiredPermission}
        </p>
      </div>
    );
  }

  return <>{children}</>;
};

// Export with clear naming to avoid confusion
export { PermissionGate as ProtectedRoute };
