'use client';

import React, { createContext, useContext, useMemo } from 'react';
import type { InjectionToken } from 'tsyringe';

import { container } from 'tsyringe';

/**
 * DI Context for React Components
 *
 * This Context provides a React-friendly way to access dependency injection
 * while respecting React's lifecycle and hydration requirements.
 *
 * WHY THIS EXISTS:
 * - Direct `inject()` calls in React components bypass React lifecycle
 * - Can cause hydration mismatches in SSR
 * - Makes testing harder (can't mock easily)
 * - Breaks React mental model
 *
 * USAGE:
 * - Wrap your app with <DIProvider>
 * - Use useDI() hook in client components
 * - Use inject() directly in server components and services
 */

interface DIContextValue {
  resolve: <T>(token: InjectionToken<T>) => T;
}

const DIContext = createContext<DIContextValue | null>(null);

export function DIProvider({ children }: { children: React.ReactNode }) {
  const contextValue = useMemo<DIContextValue>(
    () => ({
      resolve: <T,>(token: InjectionToken<T>): T => {
        return container.resolve<T>(token);
      },
    }),
    []
  );

  return (
    <DIContext.Provider value={contextValue}>{children}</DIContext.Provider>
  );
}

/**
 * Hook to access DI container in React components
 *
 * @example
 * function MyComponent() {
 *   const logger = useDI(LoggerService);
 *   logger.info('Component mounted');
 * }
 */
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
