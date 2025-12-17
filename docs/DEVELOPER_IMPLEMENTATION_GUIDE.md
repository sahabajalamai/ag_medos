# MedOS Developer Implementation Guide

# Technical Implementation of System Rules

> **Purpose**: This document provides detailed technical instructions for implementing and maintaining MedOS system rules. It maps every rule from [SYSTEM_RULES.md](./SYSTEM_RULES.md) to actual code implementations, configurations, and development practices.

> **Audience**: Software engineers joining the MedOS team or maintaining the codebase

> **Last Updated**: December 2024 | **Version**: 1.0

---

## Table of Contents

1. [Quick Start](#quick-start)
2. [Development Environment Setup](#development-environment-setup)
3. [Data Protection Implementation](#data-protection-implementation)
4. [Clinical Safety Implementation](#clinical-safety-implementation)
5. [System Security Implementation](#system-security-implementation)
6. [Operational Discipline](#operational-discipline)
7. [Code Standards Enforcement](#code-standards-enforcement)
8. [Compliance Implementation](#compliance-implementation)
9. [Essential Developer Workflows](#essential-developer-workflows)
10. [Troubleshooting Guide](#troubleshooting-guide)

---

## Quick Start

### Prerequisites

```bash
# Required versions (enforced in package.json)
node >= 20.0.0
npm >= 10.0.0
```

### Initial Setup

```bash
# 1. Clone repository
git clone <repository-url>
cd ag_MedOS

# 2. Install dependencies
npm ci  # Use 'ci' for reproducible builds, NOT 'install'

# 3. Setup Husky (pre-commit hooks)
npm run prepare

# 4. Verify environment
npm run validate  # Runs: type-check + lint + format:check + test:coverage
```

### Pre-Development Checklist

- [ ] Read [SYSTEM_RULES.md](./SYSTEM_RULES.md)
- [ ] Review [TECHNICAL_DOCUMENTATION.md](./TECHNICAL_DOCUMENTATION.md)
- [ ] Understand the three-layer architecture (features → shared → core)
- [ ] Configure IDE with ESLint and Prettier
- [ ] Sign compliance acknowledgment (if applicable)

---

## Development Environment Setup

### IDE Configuration

#### **VS Code Settings** (Recommended)

Create `.vscode/settings.json`:

```json
{
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "typescript.tsdk": "node_modules/typescript/lib",
  "typescript.enablePromptUseWorkspaceTsdk": true,
  "eslint.validate": [
    "javascript",
    "javascriptreact",
    "typescript",
    "typescriptreact"
  ]
}
```

#### **Required Extensions**

- ESLint (`dbaeumer.vscode-eslint`)
- Prettier (`esbenp.prettier-vscode`)
- TypeScript Error Translator (optional but helpful)

### Environment Variables

**⚠️ NEVER COMMIT `.env` FILES TO GIT**

Create `.env.local` for local development:

```bash
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:3000/api

# NextAuth Configuration (DO NOT use these values in production)
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=<generate-with: openssl rand -base64 32>

# OAuth Providers (Development only)
GITHUB_ID=your_dev_github_id
GITHUB_SECRET=your_dev_github_secret

# Logging (Optional for development)
ENABLE_DEBUG_LOGGING=true
```

**Production Secrets Management**:

- Use AWS Secrets Manager / Azure Key Vault / GCP Secret Manager
- **NEVER** store secrets in environment variables in production
- Rotate secrets quarterly (or as defined in security policy)

---

## Data Protection Implementation

### Rule Mapping: Data Protection & Privacy

| System Rule                              | Implementation File                  | Technical Detail                  |
| ---------------------------------------- | ------------------------------------ | --------------------------------- |
| **NEVER** expose patient data in logs    | `src/core/logging/logger.service.ts` | PHI sanitization patterns         |
| **NEVER** store unencrypted patient data | Backend requirement                  | Frontend emits encrypted payloads |
| **ALWAYS** apply data minimization       | All API calls                        | Only request necessary fields     |
| **ALWAYS** log access attempts           | `src/core/logging/audit.service.ts`  | Immutable audit trail             |

### 1. PHI Redaction in Logging

**File**: [`src/core/logging/logger.service.ts`](file:///d:/ag_MedOS/src/core/logging/logger.service.ts)

#### How It Works

The `LoggerService` automatically sanitizes Protected Health Information (PHI) before logging:

```typescript
private sanitize(data: unknown): unknown {
  // Remove PHI before logging
  const phi_patterns = [
    /ssn|social.*security/i,
    /date.*birth|dob/i,
    /medical.*record|mrn/i,
    /phone|email/i,
  ];

  if (typeof data === 'string') {
    for (const pattern of phi_patterns) {
      if (pattern.test(data)) {
        return '[REDACTED-PHI]';
      }
    }
    return data;
  }

  if (typeof data === 'object' && data !== null) {
    const sanitized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) {
      const containsPHI = phi_patterns.some((pattern) => pattern.test(key));
      sanitized[key] = containsPHI ? '[REDACTED-PHI]' : this.sanitize(value);
    }
    return sanitized;
  }

  return data;
}
```

#### Developer Guidelines

✅ **CORRECT Usage**:

```typescript
import { inject } from '@/core/di/container';
import { LoggerService } from '@/core/logging/logger.service';

const logger = inject<LoggerService>(LoggerService);

// This is automatically sanitized
logger.info('Patient record accessed', {
  email: 'patient@example.com', // Becomes '[REDACTED-PHI]'
  mrn: 'MRN-123456', // Becomes '[REDACTED-PHI]'
  timestamp: Date.now(), // NOT redacted
});
```

❌ **INCORRECT Usage**:

```typescript
// NEVER use console.log directly for PHI
console.log('Patient:', { email: 'patient@example.com' }); // ❌ PHI LEAK!

// NEVER bypass the logger service
alert(`Patient email: ${patientEmail}`); // ❌ PHI LEAK!
```

#### Adding New PHI Patterns

To protect additional PHI types:

```typescript
// In logger.service.ts, add to phi_patterns array:
private phi_patterns = [
  // ... existing patterns
  /\b\d{10}\b/i,  // 10-digit phone numbers
  /patient_id|patient-id/i,  // Patient identifiers
];
```

### 2. Immutable Audit Trail

**File**: [`src/core/logging/audit.service.ts`](file:///d:/ag_MedOS/src/core/logging/audit.service.ts)

#### Architecture

- **Frontend Role**: EMIT-ONLY (not authoritative)
- **Backend Role**: AUTHORITATIVE (must validate and store)
- **Storage**: Immutable (S3 Object Lock / WORM)

#### Hash Chaining for Tamper Evidence

```typescript
/**
 * Compute SHA-256 hash of event data
 * Used for chain integrity and tamper detection
 */
private computeEventHash(event: Omit<AuditEvent, 'eventHash'>): string {
  const data = JSON.stringify({
    eventId: event.eventId,
    timestamp: event.timestamp,
    userId: event.userId,
    action: event.action,
    resourceType: event.resourceType,
    resourceId: event.resourceId,
    correlationId: event.correlationId,
    beforeState: event.beforeState,
    afterState: event.afterState,
    previousEventHash: event.previousEventHash,
  });

  return createHash('sha256').update(data).digest('hex');
}
```

#### Developer Guidelines

✅ **ALWAYS log critical actions**:

```typescript
const auditService = inject<AuditService>(AuditService);

await auditService.logUserAction({
  userId: session.user.id,
  action: 'UPDATE_PATIENT_RECORD',
  resourceType: 'patient',
  resourceId: patientId,
  correlationId: req.headers.get('x-correlation-id') || '',
  beforeState: { age: 30 },
  afterState: { age: 31 },
});
```

❌ **NEVER skip audit logging**:

```typescript
// ❌ Missing audit log for data modification
async function updatePatient(id: string, data: PatientData) {
  await api.put(`/patients/${id}`, data);
  // Missing: await auditService.logUserAction(...)
}
```

#### Critical Understanding

> **⚠️ FRONTEND AUDIT EMIT-ONLY**
>
> The frontend audit service **CANNOT** be trusted as the source of truth:
>
> - Malicious users can suppress frontend events (DevTools, network blocking)
> - Browser storage is not tamper-proof
> - A compromised frontend can modify or skip events
>
> **Backend MUST independently log all events to immutable storage.**

### 3. Data Minimization

**Guideline**: Only request/store fields that are clinically necessary.

#### Example: Patient Form

```typescript
// ✅ CORRECT: Only necessary fields
interface PatientBasicInfo {
  id: string;
  name: string;
  dateOfBirth: string;
  // Only include allergies if clinically relevant for this workflow
}

// ❌ INCORRECT: Over-fetching
interface PatientFullRecord {
  id: string;
  name: string;
  dateOfBirth: string;
  ssn: string; // ❌ Not needed for display
  fullMedicalHistory: []; // ❌ Not needed for this view
  insuranceDetails: {}; // ❌ Not needed for this workflow
}
```

---

## Clinical Safety Implementation

### Rule Mapping: Clinical Safety & AI Governance

| System Rule                                          | Implementation File                    | Technical Detail                              |
| ---------------------------------------------------- | -------------------------------------- | --------------------------------------------- |
| **NEVER** present AI outputs as definitive diagnoses | `src/core/ai/ai-governance.service.ts` | Confidence scores + disclaimers               |
| **NEVER** suppress drug interaction warnings         | UI components                          | Require explicit overrides with justification |
| **ALWAYS** display confidence levels                 | All AI outputs                         | Numerical + visual representation             |
| **ALWAYS** require human confirmation                | Clinical workflows                     | State machine transitions                     |

### 1. AI Governance Service

**File**: [`src/core/ai/ai-governance.service.ts`](file:///d:/ag_MedOS/src/core/ai/ai-governance.service.ts)

#### Critical Implementation

```typescript
async recordAIDecision(params: {
  userId: string;
  modelId: string;                // e.g., 'gpt-4-turbo-2024-04-09'
  modelVersion: string;           // Pinned version for reproducibility
  promptText: string;             // Input to AI model
  promptVersion: string;          // e.g., 'v2.3.1' for versioned prompts
  aiOutput: string;               // Raw AI response
  confidenceScore: number;        // 0.0 - 1.0
  humanConfirmed: boolean;        // MUST be true for clinical use
  humanOverride?: string;         // If human disagrees with AI
  isAdvisoryOnly: boolean;        // Flag for non-clinical suggestions
  correlationId: string;
}): Promise<void> {
  // Compute reproducibility hash
  const reproducibilityHash = createHash('sha256')
    .update(JSON.stringify({
      modelId: params.modelId,
      modelVersion: params.modelVersion,
      promptText: params.promptText,
      promptVersion: params.promptVersion,
    }))
    .digest('hex');

  // Store AI decision with audit trail
  await this.auditService.logUserAction({
    userId: params.userId,
    action: 'AI_CLINICAL_SUGGESTION',
    resourceType: 'ai_decision',
    resourceId: reproducibilityHash,
    correlationId: params.correlationId,
    afterState: {
      modelId: params.modelId,
      modelVersion: params.modelVersion,
      promptVersion: params.promptVersion,
      confidenceScore: params.confidenceScore,
      humanConfirmed: params.humanConfirmed,
      humanOverride: params.humanOverride,
      isAdvisoryOnly: params.isAdvisoryOnly,
      reproducibilityHash,
    },
  });
}
```

#### Developer Guidelines

✅ **ALWAYS display AI confidence**:

```tsx
function DiagnosisSuggestion({ aiResult }: Props) {
  return (
    <div className="ai-suggestion">
      <div
        className="confidence-badge"
        data-level={aiResult.confidence > 0.8 ? 'high' : 'medium'}
      >
        Confidence: {(aiResult.confidence * 100).toFixed(0)}%
      </div>
      <p className="disclaimer">
        ⚠️ This is an AI-assisted suggestion, not a diagnosis. Clinical judgment
        is required.
      </p>
      <div>{aiResult.suggestion}</div>
      <button onClick={handleHumanConfirm}>Confirm and Proceed</button>
    </div>
  );
}
```

❌ **NEVER auto-apply AI decisions**:

```typescript
// ❌ INCORRECT: Auto-applying AI diagnosis
async function applyDiagnosis(aiResult: AIResult) {
  await saveDiagnosis(aiResult.diagnosis); // ❌ Missing human confirmation!
}

// ✅ CORRECT: Require human confirmation
async function confirmDiagnosis(aiResult: AIResult, humanConfirmed: boolean) {
  if (!humanConfirmed) {
    throw new Error('Human confirmation required');
  }

  await aiGovernance.recordAIDecision({
    userId: session.user.id,
    modelId: aiResult.modelId,
    modelVersion: aiResult.modelVersion,
    promptText: aiResult.promptText,
    promptVersion: 'v1.0.0',
    aiOutput: aiResult.diagnosis,
    confidenceScore: aiResult.confidence,
    humanConfirmed: true,
    isAdvisoryOnly: false,
    correlationId: crypto.randomUUID(),
  });

  await saveDiagnosis(aiResult.diagnosis);
}
```

### 2. Clinical Workflow State Machines

**File**: `src/features/clinical-notes/machines/*`

#### Why State Machines?

State machines prevent impossible clinical states (e.g., cannot sign an unsigned note).

#### Example: Note Signing Workflow

```typescript
import { createMachine } from 'xstate';

export const noteSigningMachine = createMachine({
  id: 'noteSigning',
  initial: 'draft',
  states: {
    draft: {
      on: {
        SUBMIT_FOR_REVIEW: 'pendingReview',
      },
    },
    pendingReview: {
      on: {
        APPROVE: 'approved',
        REJECT: 'draft',
      },
    },
    approved: {
      on: {
        SIGN: 'signed',
      },
    },
    signed: {
      type: 'final', // Cannot transition from signed state
    },
  },
});
```

#### Developer Guidelines

✅ **ALWAYS use state machines for workflows**:

```typescript
import { useMachine } from '@xstate/react';

function ClinicalNoteEditor() {
  const [state, send] = useMachine(noteSigningMachine);

  return (
    <div>
      <p>Current State: {state.value}</p>

      {state.matches('draft') && (
        <button onClick={() => send({ type: 'SUBMIT_FOR_REVIEW' })}>
          Submit for Review
        </button>
      )}

      {state.matches('approved') && (
        <button onClick={() => send({ type: 'SIGN' })}>
          Sign Note
        </button>
      )}

      {state.matches('signed') && (
        <p>✅ Note is signed and finalized</p>
      )}
    </div>
  );
}
```

---

## System Security Implementation

### Rule Mapping: System Security

| System Rule                         | Implementation File    | Technical Detail              |
| ----------------------------------- | ---------------------- | ----------------------------- |
| **NEVER** allow concurrent sessions | Backend requirement    | Session tracking by IP/device |
| **ALWAYS** implement rate limiting  | Backend API            | DDoS protection               |
| **ALWAYS** validate inputs          | All forms              | Zod schema validation         |
| **ALWAYS** enforce session timeout  | NextAuth configuration | 15-minute inactivity timeout  |

### 1. Content Security Policy (CSP)

**File**: [`src/middleware.ts`](file:///d:/ag_MedOS/src/middleware.ts)

#### Production-Grade CSP (SOC 2 / ISO 27001 Compliant)

```typescript
export function middleware(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');

  // CSP Policy (PRODUCTION-GRADE - SOC 2 / ISO 27001 Compliant)
  // NO unsafe-inline, NO unsafe-eval
  const cspHeader = `
    default-src 'self';
    script-src 'self' 'nonce-${nonce}' 'strict-dynamic';
    style-src 'self' 'nonce-${nonce}';
    img-src 'self' blob: data: https:;
    font-src 'self' data:;
    connect-src 'self' https:;
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
    block-all-mixed-content;
    upgrade-insecure-requests;
  `;

  // ... set headers
}
```

#### Using Nonces in Components

**File**: [`src/app/layout.tsx`](file:///d:/ag_MedOS/src/app/layout.tsx)

```tsx
import { headers } from 'next/headers';

export default function RootLayout({ children }: Props) {
  const nonce = headers().get('x-nonce');

  return (
    <html lang="en">
      <head>
        {/* ✅ CSP nonce meta tag for client-side access */}
        {nonce && <meta property="csp-nonce" content={nonce} />}
      </head>
      <body>
        {/* All inline scripts/styles MUST use nonce attribute */}
        <script nonce={nonce}>
          console.log('CSP-compliant inline script');
        </script>
        {children}
      </body>
    </html>
  );
}
```

#### Developer Guidelines

✅ **ALWAYS use nonces for inline scripts/styles**:

```tsx
// ✅ CORRECT
<script nonce={nonce}>
  // Your code here
</script>

<style nonce={nonce}>
  {`.urgent { color: red; }`}
</style>
```

❌ **NEVER use inline handlers or styles without nonces**:

```tsx
// ❌ INCORRECT: Violates CSP
<button onclick="handleClick()">Click</button>

<div style={{ color: 'red' }}>Text</div>

// ✅ CORRECT: Use React event handlers and CSS
<button onClick={handleClick}>Click</button>

<div className="text-red">Text</div>
```

### 2. API Security

**File**: [`src/core/api/client.ts`](file:///d:/ag_MedOS/src/core/api/client.ts)

#### Correlation IDs for Request Tracing

```typescript
private async request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const correlationId = this.generateCorrelationId();
  const url = `${this.baseUrl}${endpoint}`;

  // Add default headers
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  headers.set('X-Correlation-ID', correlationId);

  // Log request (no PHI in logs!)
  this.logger.info('API Request', {
    method: options.method || 'GET',
    endpoint,
    correlationId,
  });

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    const data = await response.json();

    // Audit trail
    this.audit.logApiCall({
      endpoint,
      method: options.method || 'GET',
      status: response.status,
      correlationId,
      timestamp: new Date().toISOString(),
    });

    if (!response.ok) {
      throw new Error(
        JSON.stringify({
          message: data.message || 'Request failed',
          code: data.code || 'UNKNOWN_ERROR',
          status: response.status,
          correlationId,
        })
      );
    }

    return {
      data,
      status: response.status,
      headers: response.headers,
    };
  } catch (error) {
    this.logger.error('API Request Failed', {
      endpoint,
      correlationId,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    throw error;
  }
}
```

#### Developer Guidelines

✅ **ALWAYS use the ApiClient service**:

```typescript
const apiClient = inject<ApiClient>(ApiClient);

// ✅ CORRECT: Uses centralized client with logging, audit, correlation IDs
const response = await apiClient.get<Patient>(`/patients/${id}`);
```

❌ **NEVER make raw fetch calls**:

```typescript
// ❌ INCORRECT: Bypasses logging, audit, error handling
const response = await fetch(`/api/patients/${id}`);
const data = await response.json();
```

### 3. Input Validation with Zod

**File**: `src/features/patients/schemas/patient.schema.ts`

#### Schema Definition

```typescript
import { z } from 'zod';

export const patientSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name too long'),

  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
    .refine((date) => {
      const dob = new Date(date);
      const today = new Date();
      return dob < today;
    }, 'Date of birth must be in the past'),

  email: z.string().email('Invalid email format').optional(),

  phone: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number')
    .optional(),

  allergies: z.array(z.string()).default([]),
});

export type PatientFormData = z.infer<typeof patientSchema>;
```

#### Usage in Forms

```typescript
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { patientSchema, type PatientFormData } from './schemas/patient.schema';

function PatientForm() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PatientFormData>({
    resolver: zodResolver(patientSchema),
  });

  const onSubmit = async (data: PatientFormData) => {
    // Data is guaranteed to be valid here
    await savePatient(data);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input {...register('name')} />
      {errors.name && <span>{errors.name.message}</span>}

      <input {...register('dateOfBirth')} type="date" />
      {errors.dateOfBirth && <span>{errors.dateOfBirth.message}</span>}

      <button type="submit">Save</button>
    </form>
  );
}
```

#### Developer Guidelines

✅ **ALWAYS validate inputs with Zod**:

- Define schemas in `schemas/` directory
- Use `zodResolver` with `react-hook-form`
- Never trust user input

❌ **NEVER skip validation**:

```typescript
// ❌ INCORRECT: No validation
async function savePatient(data: any) {
  await api.post('/patients', data); // Unsafe!
}

// ✅ CORRECT: Schema validation
async function savePatient(data: unknown) {
  const validatedData = patientSchema.parse(data); // Throws if invalid
  await api.post('/patients', validatedData);
}
```

### 4. Role-Based Access Control (RBAC)

**File**: [`src/core/auth/rbac.service.ts`](file:///d:/ag_MedOS/src/core/auth/rbac.service.ts)

#### Implementation

```typescript
export enum UserRole {
  ADMIN = 'admin',
  DOCTOR = 'doctor',
  NURSE = 'nurse',
  AUDITOR = 'auditor',
}

export type Permission =
  | 'VIEW_PATIENT_DATA'
  | 'EDIT_PATIENT_DATA'
  | 'VIEW_AUDIT_LOGS'
  | 'SIGN_CLINICAL_NOTES';

@injectable()
export class RBACService {
  private rolePermissions: Record<UserRole, Permission[]> = {
    [UserRole.ADMIN]: [
      'VIEW_PATIENT_DATA',
      'EDIT_PATIENT_DATA',
      'VIEW_AUDIT_LOGS',
    ],
    [UserRole.DOCTOR]: [
      'VIEW_PATIENT_DATA',
      'EDIT_PATIENT_DATA',
      'SIGN_CLINICAL_NOTES',
    ],
    [UserRole.NURSE]: ['VIEW_PATIENT_DATA', 'EDIT_PATIENT_DATA'],
    [UserRole.AUDITOR]: ['VIEW_AUDIT_LOGS'],
  };

  hasPermission(role: UserRole, permission: Permission): boolean {
    return this.rolePermissions[role]?.includes(permission) ?? false;
  }

  requirePermission(role: UserRole, permission: Permission): void {
    if (!this.hasPermission(role, permission)) {
      throw new Error(`Access Denied: Required permission ${permission}`);
    }
  }
}
```

#### Usage in Components

**File**: [`src/shared/components/PermissionGate.tsx`](file:///d:/ag_MedOS/src/shared/components/PermissionGate.tsx)

```tsx
/**
 * ⚠️ FRONTEND AUTHORIZATION: UX-ONLY, NOT A SECURITY BOUNDARY
 *
 * This component provides user experience hints (e.g., hiding buttons).
 * It is NOT a security control. Malicious users can bypass frontend checks.
 *
 * Backend MUST enforce all authorization:
 * - API endpoints MUST validate permissions server-side
 * - Database queries MUST include access control filters
 * - Frontend authorization is for UX convenience only
 */

export function PermissionGate({ permission, children }: PermissionGateProps) {
  const { data: session } = useSession();
  const rbacService = useDI<RBACService>(RBACService);

  if (!session?.user?.role) {
    return null;
  }

  const hasAccess = rbacService.hasPermission(
    session.user.role as UserRole,
    permission
  );

  if (!hasAccess) {
    return null; // Hide UI element
  }

  return <>{children}</>;
}
```

```tsx
// Usage example
<PermissionGate permission="SIGN_CLINICAL_NOTES">
  <button onClick={signNote}>Sign Note</button>
</PermissionGate>
```

> **⚠️ CRITICAL**: Frontend authorization is **UX-ONLY**. Backend MUST enforce all permissions.

---

## Operational Discipline

### Rule Mapping: Change Management

| System Rule                             | Implementation           | Technical Detail                 |
| --------------------------------------- | ------------------------ | -------------------------------- |
| **NEVER** deploy directly to production | CI/CD pipeline           | Staging environment required     |
| **NEVER** bypass peer review            | GitHub branch protection | Require 1+ approvals             |
| **ALWAYS** maintain rollback capability | Deployment strategy      | Blue-green or canary deployments |
| **ALWAYS** document changes             | PR templates             | Business justification required  |

### 1. Git Workflow

#### Branch Strategy

```bash
main        # Production-ready code (protected)
  ├─ dev    # Integration branch (protected)
      ├─ feature/feature-name   # Feature branches
      ├─ bugfix/bug-description # Bug fixes
      └─ hotfix/hotfix-name     # Emergency fixes
```

#### Creating a Feature Branch

```bash
# 1. Start from dev
git checkout dev
git pull origin dev

# 2. Create feature branch
git checkout -b feature/patient-search

# 3. Make changes
# ... code changes ...

# 4. Commit with conventional commits
git add .
git commit -m "feat(patients): add search functionality"

# 5. Push and create PR
git push origin feature/patient-search
```

#### Conventional Commit Messages

Use the following format:

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

**Types**:

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Build process or auxiliary tool changes

**Examples**:

```bash
feat(auth): implement role-based access control
fix(logging): sanitize PHI in error messages
docs(api): add API documentation for patient endpoints
refactor(di): migrate to Context API for DI
test(audit): add integration tests for audit service
```

### 2. Pre-Commit Hooks

**File**: [`.husky/pre-commit`](file:///d:/ag_MedOS/.husky/pre-commit)

Husky automatically runs lint-staged before each commit:

```bash
#!/usr/bin/env sh
. "$(dirname -- "$0")/_/husky.sh"

npx lint-staged
```

**File**: [`.lintstagedrc.json`](file:///d:/ag_MedOS/.lintstagedrc.json)

```json
{
  "*.{ts,tsx}": ["eslint --fix", "prettier --write"],
  "*.{md,json}": ["prettier --write"]
}
```

#### What Gets Checked

1. **TypeScript files**: ESLint + Prettier
2. **Markdown/JSON**: Prettier formatting
3. **Prevents commit if**:
   - ESLint errors exist
   - Type errors exist
   - Formatting is incorrect

### 3. CI/CD Pipeline

**File**: [`.github/workflows/ci.yml`](file:///d:/ag_MedOS/.github/workflows/ci.yml)

```yaml
name: Healthcare CI/CD

on:
  push:
    branches: ['main']
  pull_request:
    branches: ['main']

jobs:
  validate:
    name: Validation & Tests
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install Dependencies
        run: npm ci

      - name: Type Check
        run: npm run type-check

      - name: Lint
        run: npm run lint

      - name: Unit Tests
        run: npm run test:coverage

      - name: Verify Architecture
        run: npm run test:architecture

      - name: Build
        run: npm run build
```

#### Pipeline Stages

1. **Type Check**: Ensures no TypeScript errors (`tsc --noEmit`)
2. **Lint**: Runs ESLint with zero warnings allowed
3. **Unit Tests**: Runs Vitest with 80% coverage threshold
4. **Architecture Tests**: Validates layered architecture boundaries
5. **Build**: Ensures production build succeeds

**All stages must pass for merge approval.**

### 4. Pull Request Template

Create `.github/pull_request_template.md`:

```markdown
## Description

<!-- Describe what this PR does -->

## Type of Change

- [ ] Bug fix (non-breaking change)
- [ ] New feature (non-breaking change)
- [ ] Breaking change (fix or feature that would cause existing functionality to not work as expected)
- [ ] Documentation update

## Checklist

- [ ] My code follows the code style of this project
- [ ] I have performed a self-review of my own code
- [ ] I have commented my code, particularly in hard-to-understand areas
- [ ] I have made corresponding changes to the documentation
- [ ] My changes generate no new warnings
- [ ] I have added tests that prove my fix is effective or that my feature works
- [ ] New and existing unit tests pass locally with my changes
- [ ] Any dependent changes have been merged and published

## Testing

<!-- Describe how you tested this PR -->

## Security Considerations

<!-- Any security implications? PHI handling changes? -->

## Compliance Impact

<!-- Does this affect HIPAA compliance? -->
```

---

## Code Standards Enforcement

### Rule Mapping: Code Quality

| System Rule                                 | Implementation | Technical Detail            |
| ------------------------------------------- | -------------- | --------------------------- |
| **NEVER** commit code without passing tests | Pre-push hook  | Runs test suite             |
| **NEVER** merge code with security warnings | ESLint + CI/CD | Fails build                 |
| **NEVER** use deprecated libraries          | npm audit      | Automated dependency checks |
| **ALWAYS** perform static analysis          | ESLint         | Pre-commit                  |
| **ALWAYS** maintain 80% coverage            | Vitest         | Coverage threshold enforced |

### 1. ESLint Configuration

**File**: [`.eslintrc.json`](file:///d:/ag_MedOS/.eslintrc.json)

#### Architectural Boundaries Enforcement

```json
{
  "plugins": ["@typescript-eslint", "boundaries"],
  "settings": {
    "boundaries/elements": [
      { "type": "features", "pattern": "src/features/*" },
      { "type": "shared", "pattern": "src/shared/*" },
      { "type": "core", "pattern": "src/core/*" }
    ]
  },
  "rules": {
    "@typescript-eslint/no-explicit-any": "error",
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
    ],
    "boundaries/element-types": [
      "error",
      {
        "default": "disallow",
        "rules": [
          { "from": "features", "allow": ["shared", "core"] },
          { "from": "shared", "allow": ["core"] },
          { "from": "core", "allow": ["core", "shared"] }
        ]
      }
    ]
  }
}
```

#### What This Enforces

1. **No `any` types**: All types must be explicit
2. **Layered architecture**:
   - Features can import from shared and core
   - Shared can import from core
   - Core is self-contained
   - **Cross-feature imports are forbidden**
3. **DI lifecycle safety**: Cannot use `inject()` directly in React components

#### Developer Guidelines

✅ **CORRECT**:

```typescript
// ✅ Feature imports from shared
import { Button } from '@/shared/components/Button';

// ✅ Shared imports from core
import { LoggerService } from '@/core/logging/logger.service';

// ✅ Using useDI hook in React components
import { useDI } from '@/core/di/DIContext';
const logger = useDI<LoggerService>(LoggerService);
```

❌ **INCORRECT**:

```typescript
// ❌ Cross-feature import
import { PatientForm } from '@/features/patients/components/PatientForm';
// Used in: src/features/clinical-notes/components/NoteEditor.tsx
// ERROR: boundaries/element-types

// ❌ Direct inject() in React component
import { inject } from '@/core/di/container';
const logger = inject<LoggerService>(LoggerService);
// ERROR: no-restricted-imports
```

### 2. TypeScript Configuration

**File**: [`tsconfig.json`](file:///d:/ag_MedOS/tsconfig.json)

#### Strict Type Safety

```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "strictBindCallApply": true,
    "strictPropertyInitialization": true,
    "noImplicitThis": true,
    "alwaysStrict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedSideEffectImports": true,
    "exactOptionalPropertyTypes": true,
    "noPropertyAccessFromIndexSignature": true
  }
}
```

#### Key Settings Explained

| Setting                              | Purpose                                              | Example                             |
| ------------------------------------ | ---------------------------------------------------- | ----------------------------------- |
| `noUncheckedIndexedAccess`           | Array/object access returns `T \| undefined`         | `arr[0]` is `string \| undefined`   |
| `exactOptionalPropertyTypes`         | Optional properties cannot be explicitly `undefined` | Cannot set optional to `undefined`  |
| `noPropertyAccessFromIndexSignature` | Requires bracket notation for dynamic keys           | Must use `obj['key']` not `obj.key` |

#### Developer Guidelines

✅ **CORRECT**:

```typescript
// ✅ Handle undefined from array access
const users = ['Alice', 'Bob'];
const user = users[5];
if (user) {
  console.log(user.toUpperCase()); // Safe
}

// ✅ Use bracket notation for dynamic keys
const key = 'name';
const value = obj[key]; // OK with bracket notation
```

❌ **INCORRECT**:

```typescript
// ❌ Assume array access is defined
const users = ['Alice', 'Bob'];
const user = users[5];
console.log(user.toUpperCase()); // ERROR: user might be undefined

// ❌ Use dot notation for dynamic keys
const key = 'name';
const value = obj.key; // ERROR: noPropertyAccessFromIndexSignature
```

### 3. Testing Requirements

**File**: [`vitest.config.ts`](file:///d:/ag_MedOS/vitest.config.ts)

#### Coverage Thresholds

```typescript
export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'tests/',
        '**/*.d.ts',
        '**/*.config.*',
        '**/mockData/*',
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
      },
    },
  },
});
```

#### Running Tests

```bash
# Unit tests with watch mode
npm run test

# Generate coverage report
npm run test:coverage

# E2E tests with Playwright
npm run test:e2e

# Architecture validation
npm run test:architecture
```

#### Writing Tests

```typescript
// Example: src/core/auth/rbac.service.test.ts
import { describe, it, expect } from 'vitest';
import { RBACService, UserRole } from './rbac.service';

describe('RBACService', () => {
  it('should grant permission for authorized role', () => {
    const rbac = new RBACService();
    const hasPermission = rbac.hasPermission(
      UserRole.DOCTOR,
      'VIEW_PATIENT_DATA'
    );
    expect(hasPermission).toBe(true);
  });

  it('should deny permission for unauthorized role', () => {
    const rbac = new RBACService();
    const hasPermission = rbac.hasPermission(
      UserRole.AUDITOR,
      'EDIT_PATIENT_DATA'
    );
    expect(hasPermission).toBe(false);
  });
});
```

---

## Compliance Implementation

### Rule Mapping: Regulatory Compliance

| System Rule                                | Implementation    | Evidence Location                   |
| ------------------------------------------ | ----------------- | ----------------------------------- |
| **ALWAYS** maintain HIPAA compliance       | Entire system     | `docs/compliance/`                  |
| **ALWAYS** maintain current certifications | Documentation     | `docs/compliance/certifications.md` |
| **ALWAYS** keep accurate records           | Audit service     | Immutable storage                   |
| **ALWAYS** document data flows             | Architecture docs | `docs/architecture/`                |

### 1. HIPAA Compliance Checklist

#### Administrative Safeguards (§164.308)

- ✅ **Security Management Process** ([§164.308(a)(1)](https://www.hhs.gov/hipaa/for-professionals/security/laws-regulations/index.html))
  - File: `docs/security/incident-response-plan.md`
  - Conduct risk assessments quarterly
- ✅ **Workforce Security** (§164.308(a)(3))
  - File: `src/core/auth/rbac.service.ts`
  - Role-based access control implemented
- ✅ **Information Access Management** (§164.308(a)(4))
  - File: `src/shared/components/PermissionGate.tsx`
  - Access authorization and establishment

#### Physical Safeguards (§164.310)

_Backend responsibility - not applicable to frontend_

#### Technical Safeguards (§164.312)

- ✅ **Access Control** (§164.312(a)(1))
  - File: `src/core/auth/rbac.service.ts`
  - Unique user identification, automatic logoff
- ✅ **Audit Controls** (§164.312(b))
  - File: `src/core/logging/audit.service.ts`
  - Hardware, software, procedural mechanisms to record and examine activity
- ✅ **Integrity** (§164.312(c)(1))
  - File: `src/core/logging/audit.service.ts`
  - SHA-256 hash chaining prevents tampering
- ✅ **Transmission Security** (§164.312(e)(1))
  - File: `src/middleware.ts`
  - TLS 1.3, HSTS headers, upgrade-insecure-requests

### 2. Breach Notification Requirements

**Reference**: [docs/security/incident-response-plan.md](file:///d:/ag_MedOS/docs/security/incident-response-plan.md)

#### Timeline (HIPAA §164.404)

| Event                                    | Maximum Time                         |
| ---------------------------------------- | ------------------------------------ |
| Discovery → Assessment                   | 24 hours                             |
| Assessment → Containment                 | 48 hours                             |
| Containment → Notification (individuals) | 60 days                              |
| Containment → Notification (HHS)         | 60 days (or annual if <500 affected) |
| Containment → Notification (media)       | 60 days (if >500 affected)           |

#### Developer Responsibilities

If you discover a potential breach:

1. **Immediately notify**: security@medos.com
2. **Do not**: Attempt to cover up or minimize
3. **Preserve**: All logs and evidence
4. **Document**: What you observed, when, how

---

## Essential Developer Workflows

### Dependency Injection (DI)

#### React Components (Client-Side)

**File**: [`src/core/di/DIContext.tsx`](file:///d:/ag_MedOS/src/core/di/DIContext.tsx)

```tsx
'use client';

import { useDI } from '@/core/di/DIContext';
import { LoggerService } from '@/core/logging/logger.service';

export function MyComponent() {
  const logger = useDI<LoggerService>(LoggerService);

  const handleClick = () => {
    logger.info('Button clicked');
  };

  return <button onClick={handleClick}>Click Me</button>;
}
```

#### Server Components

```typescript
import { inject } from '@/core/di/container';
import { LoggerService } from '@/core/logging/logger.service';

export default async function ServerComponent() {
  const logger = inject<LoggerService>(LoggerService);

  logger.info('Server component rendered');

  return <div>Hello from server</div>;
}
```

### Adding a New Feature

#### Step-by-Step Guide

1. **Create feature directory**:

```bash
mkdir -p src/features/my-feature/{components,schemas,types}
```

2. **Define types**:

```typescript
// src/features/my-feature/types/index.ts
export interface MyFeatureData {
  id: string;
  name: string;
  createdAt: Date;
}
```

3. **Create Zod schema**:

```typescript
// src/features/my-feature/schemas/my-feature.schema.ts
import { z } from 'zod';

export const myFeatureSchema = z.object({
  name: z.string().min(1, 'Name is required'),
});

export type MyFeatureFormData = z.infer<typeof myFeatureSchema>;
```

4. **Create component**:

```tsx
// src/features/my-feature/components/MyFeatureForm.tsx
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  myFeatureSchema,
  type MyFeatureFormData,
} from '../schemas/my-feature.schema';
import { useDI } from '@/core/di/DIContext';
import { AuditService } from '@/core/logging/audit.service';

export function MyFeatureForm() {
  const auditService = useDI<AuditService>(AuditService);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<MyFeatureFormData>({
    resolver: zodResolver(myFeatureSchema),
  });

  const onSubmit = async (data: MyFeatureFormData) => {
    // Audit log
    await auditService.logUserAction({
      userId: 'user-123',
      action: 'CREATE_MY_FEATURE',
      resourceType: 'my_feature',
      resourceId: crypto.randomUUID(),
      correlationId: crypto.randomUUID(),
      afterState: data,
    });

    // Save data...
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input {...register('name')} />
      {errors.name && <span>{errors.name.message}</span>}
      <button type="submit">Save</button>
    </form>
  );
}
```

5. **Add tests**:

```typescript
// src/features/my-feature/components/MyFeatureForm.test.tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MyFeatureForm } from './MyFeatureForm';

describe('MyFeatureForm', () => {
  it('renders form fields', () => {
    render(<MyFeatureForm />);
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });
});
```

6. **Update documentation**:

```markdown
<!-- src/features/my-feature/README.md -->

# My Feature

## Purpose

Describe what this feature does.

## Components

- `MyFeatureForm`: Form for creating/editing

## Usage

\`\`\`tsx
import { MyFeatureForm } from '@/features/my-feature/components/MyFeatureForm';

<MyFeatureForm />
\`\`\`
```

### Adding a New Service

1. **Create service file**:

```bash
touch src/core/my-service/my.service.ts
```

2. **Implement service**:

```typescript
// src/core/my-service/my.service.ts
import { injectable } from 'tsyringe';
import { LoggerService } from '@/core/logging/logger.service';

@injectable()
export class MyService {
  constructor(private logger: LoggerService) {}

  async doSomething(): Promise<void> {
    this.logger.info('MyService: doing something');
  }
}
```

3. **Register in DI container**:

```typescript
// src/core/di/container.ts
import { MyService } from '@/core/my-service/my.service';

export function setupDI(): void {
  // ... existing registrations
  container.registerSingleton(MyService);
}
```

4. **Use service**:

```typescript
import { useDI } from '@/core/di/DIContext';
import { MyService } from '@/core/my-service/my.service';

const myService = useDI<MyService>(MyService);
await myService.doSomething();
```

---

## Troubleshooting Guide

### Common Issues

#### 1. "Cannot use inject() in React components"

**Error**:

```
ESLint: Do not use inject() directly in React components. Use useDI() hook
```

**Solution**:

```typescript
// ❌ INCORRECT
import { inject } from '@/core/di/container';
const logger = inject<LoggerService>(LoggerService);

// ✅ CORRECT
import { useDI } from '@/core/di/DIContext';
const logger = useDI<LoggerService>(LoggerService);
```

#### 2. "Cross-feature import detected"

**Error**:

```
ESLint: boundaries/element-types - Feature A cannot import from Feature B
```

**Solution**:

- Move shared logic to `src/shared/`
- Use composition instead of direct imports

```typescript
// ❌ INCORRECT
import { PatientForm } from '@/features/patients/components/PatientForm';

// ✅ CORRECT: Move shared form to shared/
import { FormField } from '@/shared/components/FormField';
```

#### 3. "Type error: Property might be undefined"

**Error**:

```
TS18048: 'user' is possibly 'undefined'
```

**Solution**:

```typescript
// ❌ INCORRECT
const user = users[0];
console.log(user.name); // Error!

// ✅ CORRECT
const user = users[0];
if (user) {
  console.log(user.name); // Safe
}

// Or use optional chaining
console.log(users[0]?.name);
```

#### 4. "Coverage below threshold"

**Error**:

```
ERROR: Coverage for lines (75%) does not meet threshold (80%)
```

**Solution**:

- Add unit tests for uncovered code
- Check coverage report: `npm run test:coverage`
- Review HTML report in `coverage/index.html`

#### 5. "CSP violation in browser console"

**Error**:

```
Refused to execute inline script because it violates CSP directive
```

**Solution**:

```tsx
// ❌ INCORRECT: No nonce
<script>console.log('test')</script>

// ✅ CORRECT: Use nonce
const nonce = headers().get('x-nonce');
<script nonce={nonce}>console.log('test')</script>

// Or better: Extract to external file
<script src="/scripts/my-script.js"></script>
```

### Debug Checklist

Before asking for help, verify:

- [ ] `npm run validate` passes locally
- [ ] All tests pass: `npm run test`
- [ ] ESLint has no errors: `npm run lint`
- [ ] Types are correct: `npm run type-check`
- [ ] Code is formatted: `npm run format`
- [ ] Git hooks are installed: `npm run prepare`
- [ ] Dependencies are up to date: `npm ci`

---

## Further Reading

### Internal Documentation

- [SYSTEM_RULES.md](file:///d:/ag_MedOS/docs/SYSTEM_RULES.md) - Plain English system rules (mandatory)
- [TECHNICAL_DOCUMENTATION.md](file:///d:/ag_MedOS/docs/TECHNICAL_DOCUMENTATION.md) - Comprehensive technical guide
- [docs/security/authorization-model.md](file:///d:/ag_MedOS/docs/security/authorization-model.md) - Authorization architecture
- [docs/security/csp-verification.md](file:///d:/ag_MedOS/docs/security/csp-verification.md) - CSP compliance verification
- [docs/security/incident-response-plan.md](file:///d:/ag_MedOS/docs/security/incident-response-plan.md) - Security incident procedures

### External Resources

#### HIPAA Compliance

- [HHS HIPAA for Professionals](https://www.hhs.gov/hipaa/for-professionals/index.html)
- [HIPAA Security Rule](https://www.hhs.gov/hipaa/for-professionals/security/index.html)
- [Breach Notification Rule](https://www.hhs.gov/hipaa/for-professionals/breach-notification/index.html)

#### Security Standards

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [OWASP Secure Coding Practices](https://owasp.org/www-project-secure-coding-practices-quick-reference-guide/)
- [Content Security Policy Reference](https://content-security-policy.com/)

#### TypeScript / React

- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [React Documentation](https://react.dev/)
- [Next.js Documentation](https://nextjs.org/docs)
- [Zod Documentation](https://zod.dev/)

---

## Appendix: Quick Reference Commands

### Daily Development

```bash
# Start development server
npm run dev

# Run tests in watch mode
npm run test

# Fix linting issues
npm run lint:fix

# Format code
npm run format

# Full validation before commit
npm run validate
```

### Pre-Push Validation

```bash
# Type check
npm run type-check

# Lint with zero warnings
npm run lint -- --max-warnings 0

# Coverage report
npm run test:coverage

# Architecture validation
npm run test:architecture

# Production build
npm run build
```

### Dependency Management

```bash
# Install exact versions (production)
npm ci

# Check for security vulnerabilities
npm audit

# Update dependencies
npm update

# Check for outdated packages
npm outdated
```

### Git Operations

```bash
# Create feature branch
git checkout -b feature/my-feature

# Conventional commit
git commit -m "feat(scope): description"

# Push and create PR
git push -u origin feature/my-feature
```

---

## Acknowledgment & Compliance

> **⚠️ MANDATORY**
>
> By working on this codebase, you acknowledge:
>
> 1. I have read and understand [SYSTEM_RULES.md](./SYSTEM_RULES.md)
> 2. I will follow all security, privacy, and compliance requirements
> 3. I will report any suspected violations immediately
> 4. I understand patient safety is the highest priority
> 5. I will never compromise on code quality or skip validation steps

**Document Maintainer**: MedOS Engineering Team  
**Last Reviewed**: December 2024  
**Next Review**: March 2025

---
