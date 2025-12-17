'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Global Error Boundary
 *
 * Catches React errors and provides PHI-safe fallback UI.
 *
 * SECURITY: Never display raw error messages to users.
 * They may contain PHI or sensitive system information.
 *
 * NOTE: Error boundaries are class components and cannot use hooks.
 * Logging is done via console.error (backend should collect these logs).
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // Log error to console (backend should collect these logs)
    // PHI will be redacted by backend log aggregation
    console.error('[ERROR BOUNDARY]', {
      error: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
    });
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className="flex min-h-screen items-center justify-center bg-gray-50">
            <div className="max-w-md rounded-lg bg-white p-8 shadow-lg">
              <h1 className="mb-4 text-2xl font-bold text-red-600">
                Something went wrong
              </h1>
              <p className="mb-4 text-gray-700">
                We&apos;re sorry, but an unexpected error occurred. Our team has
                been notified.
              </p>
              <button
                onClick={() => window.location.reload()}
                className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
              >
                Reload Page
              </button>
            </div>
          </div>
        )
      );
    }

    return this.props.children;
  }
}
