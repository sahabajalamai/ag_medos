# Authorization Model

## Overview

This document clarifies the authorization architecture for the MedOS healthcare platform, distinguishing between frontend UX controls and backend security enforcement.

## Critical Security Principle

**Frontend authorization checks are UX-ONLY. They are NOT security controls.**

### Frontend Responsibilities

Frontend authorization serves **user experience purposes only**:

- ✅ Show/hide UI elements based on user role
- ✅ Disable buttons for unauthorized actions
- ✅ Provide helpful error messages
- ✅ Reduce unnecessary API calls
- ✅ Improve perceived performance

### Backend Responsibilities (MANDATORY)

Backend MUST revalidate ALL permissions on EVERY request:

- ✅ Verify user identity (authentication)
- ✅ Check user permissions (authorization)
- ✅ Validate request parameters
- ✅ Enforce business rules
- ✅ Log all access attempts

## Why This Matters

### Compliance Requirements

- **HIPAA §164.312(a)(1)** - Access Control: "Implement technical policies and procedures... that allow only authorized persons to access electronic protected health information."
- **SOC 2 CC6.1** - Logical Access Controls: "The entity implements logical access security software, infrastructure, and architectures over protected information assets to protect them from security events."
- **ISO 27001 A.9.4.1** - Information Access Restriction: "Access to information and application system functions shall be restricted in accordance with the access control policy."

### Attack Scenarios

**Scenario 1: Browser DevTools Manipulation**

```javascript
// Attacker opens browser console
localStorage.setItem('userRole', 'ADMIN');
// Frontend now shows admin UI
// BUT: Backend still rejects unauthorized API calls
```

**Scenario 2: API Direct Access**

```bash
# Attacker bypasses frontend entirely
curl -X POST https://api.medos.com/patients/123/delete \
  -H "Authorization: Bearer stolen-token"

# Backend MUST verify:
# 1. Token is valid
# 2. User has DELETE_PATIENT permission
# 3. User has access to patient 123
```

## Implementation

### Frontend (UX Layer)

```typescript
// src/shared/components/ProtectedRoute.tsx
export const ProtectedRoute = ({ children, requiredPermission }) => {
  const { data: session } = useSession();
  const rbacService = useDI(RBACService);

  // UX-ONLY CHECK: Prevent unnecessary API calls
  if (!session) {
    router.push('/login');
    return null;
  }

  const userRole = session.user.role;

  // UX-ONLY CHECK: Hide UI for unauthorized users
  if (!rbacService.hasPermission(userRole, requiredPermission)) {
    return <div>You don't have permission to view this page.</div>;
  }

  return <>{children}</>;
};
```

### Backend (Security Layer)

```typescript
// Example: API Route Handler
export async function DELETE(request: Request) {
  // 1. Authenticate user
  const session = await getServerSession();
  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 2. Authorize action (MANDATORY SECURITY CHECK)
  const rbacService = inject<RBACService>(RBACService);
  if (
    !rbacService.hasPermission(session.user.role, Permission.DELETE_PATIENT)
  ) {
    // Log unauthorized access attempt
    await auditService.logUserAction({
      userId: session.user.id,
      action: 'UNAUTHORIZED_DELETE_ATTEMPT',
      resourceType: 'patient',
      resourceId: patientId,
      correlationId: request.headers.get('x-correlation-id'),
    });

    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  // 3. Perform action
  await deletePatient(patientId);

  // 4. Audit log
  await auditService.logUserAction({
    userId: session.user.id,
    action: 'DELETE_PATIENT',
    resourceType: 'patient',
    resourceId: patientId,
    correlationId: request.headers.get('x-correlation-id'),
  });

  return Response.json({ success: true });
}
```

## Deny-by-Default Pattern

All protected resources MUST implement deny-by-default:

```typescript
// ❌ BAD: Allow-by-default
if (user.role === 'ADMIN') {
  // allow access
}
// Implicit: everyone else has access (DANGEROUS!)

// ✅ GOOD: Deny-by-default
if (user.role !== 'ADMIN') {
  return Response.json({ error: 'Forbidden' }, { status: 403 });
}
// Explicit: only admins have access
```

## Role-Based Access Control (RBAC)

### Roles

| Role    | Description                             |
| ------- | --------------------------------------- |
| ADMIN   | Full system access                      |
| DOCTOR  | Can view, edit, and sign clinical notes |
| NURSE   | Can view and edit patient records       |
| AUDITOR | Read-only access to audit logs          |

### Permissions

| Permission     | ADMIN | DOCTOR | NURSE | AUDITOR |
| -------------- | ----- | ------ | ----- | ------- |
| VIEW_PHR       | ✅    | ✅     | ✅    | ❌      |
| EDIT_PHR       | ✅    | ✅     | ✅    | ❌      |
| SIGN_NOTE      | ✅    | ✅     | ❌    | ❌      |
| VIEW_AUDIT_LOG | ✅    | ❌     | ❌    | ✅      |
| MANAGE_USERS   | ✅    | ❌     | ❌    | ❌      |

## Testing Authorization

### Frontend Tests

```typescript
describe('ProtectedRoute', () => {
  it('should hide content for unauthorized users', () => {
    const { container } = render(
      <ProtectedRoute requiredPermission={Permission.MANAGE_USERS}>
        <div>Admin Content</div>
      </ProtectedRoute>
    );

    expect(container).not.toHaveTextContent('Admin Content');
  });
});
```

### Backend Tests

```typescript
describe('DELETE /api/patients/:id', () => {
  it('should reject unauthorized users', async () => {
    const response = await fetch('/api/patients/123', {
      method: 'DELETE',
      headers: {
        Authorization: 'Bearer nurse-token',
      },
    });

    expect(response.status).toBe(403);
  });
});
```

## Audit Requirements

All authorization failures MUST be logged:

```typescript
await auditService.logUserAction({
  userId: session.user.id,
  action: 'AUTHORIZATION_FAILURE',
  resourceType: 'patient',
  resourceId: patientId,
  correlationId: correlationId,
  afterState: {
    requiredPermission: Permission.DELETE_PATIENT,
    userRole: session.user.role,
    reason: 'Insufficient permissions',
  },
});
```

## Summary

| Layer    | Purpose          | Trust Level | Enforcement |
| -------- | ---------------- | ----------- | ----------- |
| Frontend | User Experience  | ZERO        | Optional    |
| Backend  | Security Control | FULL        | MANDATORY   |

**Remember**: The frontend is hostile territory. Never trust it for security decisions.
