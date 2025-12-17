# Dependency Injection in React Components

This document explains how to use dependency injection (DI) in React components within the MedOS application.

## Quick Start

### ✅ DO: Use `useDI()` Hook

```tsx
'use client';

import { useDI } from '@/core/di/DIContext';
import { LoggerService } from '@/core/logging/logger.service';

export function MyComponent() {
  const logger = useDI(LoggerService);

  logger.info('Component mounted');
  return <div>Hello World</div>;
}
```

### ❌ DON'T: Use Direct `inject()` Calls

```tsx
'use client';

import { inject } from '@/core/di/container'; // ❌ ESLint error!
import { LoggerService } from '@/core/logging/logger.service';

export function MyComponent() {
  const logger = inject(LoggerService); // ❌ Breaks React lifecycle
  return <div>Hello World</div>;
}
```

## Why `useDI()` Exists

Direct `inject()` calls in React components cause several problems:

### 1. **React Lifecycle Issues**

- `inject()` runs outside React's lifecycle
- Can cause stale closures and memory leaks
- Doesn't re-render when dependencies change

### 2. **SSR Hydration Mismatches**

- Server-side rendering may resolve different instances
- Client hydration expects same instance
- Results in hydration errors in production

### 3. **Testing Difficulties**

- Direct `inject()` calls are hard to mock
- Can't easily swap implementations in tests
- Breaks component isolation

### 4. **Breaks React Mental Model**

- React expects hooks for external state
- Direct DI calls bypass React's dependency tracking
- Makes code harder to understand for React developers

## ESLint Rule Enforcement

The codebase enforces this pattern with an ESLint rule:

```json
{
  "rules": {
    "no-restricted-imports": [
      "error",
      {
        "paths": [
          {
            "name": "@/core/di/container",
            "importNames": ["inject"],
            "message": "Do not use inject() directly in React components. Use useDI() hook from @/core/di/DIContext instead."
          }
        ]
      }
    ]
  }
}
```

**What it does:**

- Blocks importing `inject` from `@/core/di/container`
- Provides helpful error message
- Catches violations at lint time (before runtime)

**Test Results:**

- ✅ Catches direct `inject()` imports ([BadComponent.tsx](file:///d:/ag_MedOS/src/features/test/BadComponent.tsx))
- ✅ Allows `useDI()` hook usage ([GoodComponent.tsx](file:///d:/ag_MedOS/src/features/test/GoodComponent.tsx))

## Implementation Details

### The `useDI()` Hook

Located in [DIContext.tsx](file:///d:/ag_MedOS/src/core/di/DIContext.tsx):

```tsx
export function useDI<T>(token: InjectionToken<T>): T {
  const context = useContext(DIContext);

  if (!context) {
    throw new Error(
      'useDI must be used within a DIProvider. ' +
        'Wrap your app with <DIProvider> in layout.tsx'
    );
  }

  return context.resolve(token);
}
```

**How it works:**

1. Uses React Context to access DI container
2. Respects React lifecycle and re-renders
3. Throws helpful error if DIProvider is missing
4. Type-safe with TypeScript generics

### The DIProvider

Wrap your app with `<DIProvider>` in your root layout:

```tsx
// app/layout.tsx
import { DIProvider } from '@/core/di/DIContext';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <DIProvider>{children}</DIProvider>
      </body>
    </html>
  );
}
```

## Common Patterns

### Multiple Dependencies

```tsx
export function MyComponent() {
  const logger = useDI(LoggerService);
  const rbac = useDI(RBACService);
  const audit = useDI(AuditService);

  // Use all three services...
}
```

### With Other Hooks

```tsx
export function MyComponent() {
  const logger = useDI(LoggerService);
  const [count, setCount] = useState(0);

  useEffect(() => {
    logger.info('Count changed', { count });
  }, [count, logger]);

  return <button onClick={() => setCount(count + 1)}>Count: {count}</button>;
}
```

### Server Components

In **server components**, you can still use direct `inject()`:

```tsx
// app/dashboard/page.tsx (Server Component)
import { inject } from '@/core/di/container'; // ✅ OK in server components
import { LoggerService } from '@/core/logging/logger.service';

export default async function DashboardPage() {
  const logger = inject(LoggerService); // ✅ No React lifecycle issues
  logger.info('Dashboard page rendered');

  return <div>Dashboard</div>;
}
```

## Testing

### Mocking Dependencies

```tsx
import { render } from '@testing-library/react';
import { DIProvider } from '@/core/di/DIContext';
import { container } from 'tsyringe';

test('MyComponent logs on mount', () => {
  const mockLogger = {
    info: vi.fn(),
  };

  container.registerInstance(LoggerService, mockLogger);

  render(
    <DIProvider>
      <MyComponent />
    </DIProvider>
  );

  expect(mockLogger.info).toHaveBeenCalledWith('Component mounted');
});
```

## Migration Guide

If you have existing code using direct `inject()` calls:

### Before (❌ Old Pattern)

```tsx
import { inject } from '@/core/di/container';
import { LoggerService } from '@/core/logging/logger.service';

export function MyComponent() {
  const logger = inject(LoggerService);
  return <div>Hello</div>;
}
```

### After (✅ New Pattern)

```tsx
import { useDI } from '@/core/di/DIContext';
import { LoggerService } from '@/core/logging/logger.service';

export function MyComponent() {
  const logger = useDI(LoggerService);
  return <div>Hello</div>;
}
```

**Steps:**

1. Replace `import { inject }` with `import { useDI }`
2. Change import path from `@/core/di/container` to `@/core/di/DIContext`
3. Replace `inject(Token)` with `useDI(Token)`
4. Run `npm run lint` to verify

## Real-World Examples

- [ProtectedRoute.tsx](file:///d:/ag_MedOS/src/shared/components/ProtectedRoute.tsx#L36) - Uses `useDI(RBACService)`
- [PermissionGate.tsx](file:///d:/ag_MedOS/src/shared/components/PermissionGate.tsx#L68) - Uses `useDI(RBACService)`
- [PatientForm.tsx](file:///d:/ag_MedOS/src/features/patients/components/PatientForm.tsx#L13) - Uses `useDI(AuditService)`

## Summary

| Aspect                | `inject()`   | `useDI()`        |
| --------------------- | ------------ | ---------------- |
| **React Components**  | ❌ Don't use | ✅ Use this      |
| **Server Components** | ✅ OK to use | ❌ Not available |
| **Services/Utils**    | ✅ Use this  | ❌ Not available |
| **Lifecycle Safe**    | ❌ No        | ✅ Yes           |
| **SSR Compatible**    | ❌ No        | ✅ Yes           |
| **Easy to Test**      | ❌ No        | ✅ Yes           |
| **ESLint Enforced**   | ✅ Yes       | ✅ Yes           |
