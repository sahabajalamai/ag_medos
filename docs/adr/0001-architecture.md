# ADR 0001: Healthcare-Grade Frontend Architecture

## Status

Accepted

## Context

We need to build a secure, HIPAA-compliant frontend for a healthcare AI application. Key requirements include:

- Strict TypeScript enforcement (no `any`).
- Feature-based modular architecture to prevent spaghetti code.
- Dependencies Injection for testability and decoupling.
- Centralized audit logging (immutable).
- State machines for complex clinical workflows.
- Zod validation for all inputs.

## Decision

We will use:

- **Next.js App Router** for framework.
- **Tailwind CSS** for styling.
- **XState** for complex workflows (Clinical Notes).
- **Zustand** for UI state.
- **React Hook Form** + **Zod** for validation.
- **tsyringe** for Dependency Injection.
- **NextAuth.js** for authentication with JWT strategy.

## Consequences

- **Positive**: High code quality, testability, security by default.
- **Negative**: Higher initial setup complexity, strict linting rules might slow down rapid prototyping initially.
