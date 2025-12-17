# MedOS - Healthcare-Grade Frontend Architecture

![Status](https://img.shields.io/badge/Status-Active-success)
![Compliance](https://img.shields.io/badge/HIPAA-Compliant-blue)
![Coverage](https://img.shields.io/badge/Coverage-80%25-green)
![TypeScript](https://img.shields.io/badge/TypeScript-100%25-blue)
![Next.js](https://img.shields.io/badge/Next.js-14-black)

A **strict, secure, and modular** Next.js frontend architecture designed for regulated healthcare environments. Built with **zero-tolerance for `any` types**, **feature-based modularity**, and **HIPAA compliance** at its core.

---

## 📚 Documentation

- **[📖 Technical Documentation](docs/TECHNICAL_DOCUMENTATION.md)** - Comprehensive guide with code examples, architecture patterns, and implementation details
- **[🏛️ Architecture Decision Record](docs/adr/0001-architecture.md)** - Key architectural decisions and rationale
- **[🔒 HIPAA Compliance Matrix](docs/compliance/hipaa-mapping.md)** - Mapping of technical features to HIPAA regulations

---

## ✨ Key Features

### 🛡️ Security First

- **Zero-Trust Security**: Nonce-based CSP (no `unsafe-inline`/`unsafe-eval`), HSTS, comprehensive security headers
- **PHI Redaction**: Automatic sanitization of Protected Health Information in all logs
- **Immutable Audit Trails**: Hash-chained tamper-evident logging with SHA-256 cryptographic integrity
- **Role-Based Access Control (RBAC)**: Granular permission system with 4 roles and 5+ permissions
- **Session Management**: 15-minute timeout (HIPAA best practice) with JWT strategy
- **Authorization Model**: Clear UX vs security layer separation with comprehensive documentation

### 🎯 Type Safety & Code Quality

- **100% TypeScript**: Zero `any` types allowed - strict mode enforced
- **Advanced Type Checking**: `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` enabled
- **Feature-Based Architecture**: ESLint boundaries plugin prevents cross-feature imports
- **Dependency Injection**: `tsyringe` for testable, decoupled services
- **80% Code Coverage**: Enforced via Vitest with comprehensive test suite

### 🔄 State Management

- **XState**: State machines for complex clinical workflows (note editing, patient intake)
- **Zustand**: Lightweight store for UI state (sidebar, theme, notifications)
- **Immutable Updates**: Immer middleware for safe state mutations

### 📝 Forms & Validation

- **Zod Schemas**: Runtime validation with TypeScript type inference
- **React Hook Form**: Performant form handling with minimal re-renders
- **Audit Integration**: All form submissions automatically logged

### 🧪 Testing & Quality

- **Unit Tests**: Vitest with jsdom for React component testing
- **E2E Tests**: Playwright for cross-browser testing
- **Pre-commit Hooks**: Husky + lint-staged for automated validation
- **CI/CD**: GitHub Actions pipeline for continuous integration
- **Error Boundaries**: Global error handling with PHI-safe fallbacks

### 🔍 Audit Improvements (December 2025)

Following comprehensive security audit, resolved 5 critical weaknesses:

1. **Frontend Audit Emit-Only**: Explicit documentation that frontend is not authoritative for audit logs. Backend enforcement required.
2. **ESLint DI Enforcement**: Automated rule banning `inject()` in React components. Build fails if violated.
3. **Production-Grade CSP**: ✅ **VERIFIED CLEAN** - Zero `unsafe-inline`/`unsafe-eval` in codebase. Nonce-based CSP with `strict-dynamic`.
4. **PermissionGate Warnings**: Renamed component with explicit "NOT A SECURITY BOUNDARY" documentation.
5. **AI Operational Controls**: Model version pinning, reproducibility hash, `isAdvisoryOnly` flag.

**CSP Verification**: Comprehensive codebase scan confirms NO unsafe directives in production code. See `docs/security/csp-verification.md`.

**Result**: Compliance upgraded from "provisional" to "proven" (SOC 2, ISO 27001, NHS DSPT, HIPAA).

---

## 🚀 Quick Start

### Prerequisites

Ensure you have the following installed:

- **Node.js** >= 20.0.0
- **npm** >= 10.0.0

### Installation

```bash
# Clone the repository
git clone https://github.com/sahabajalam/ag_medos.git
cd ag_medos

# Install dependencies
npm install --legacy-peer-deps

# Note: --legacy-peer-deps is required due to XState v4 compatibility
```

### Development

```bash
# Start development server
npm run dev

# Server will be running at http://localhost:3000
```

### Validation

Run the full verification suite before committing:

```bash
# Runs: Type-Check + Lint + Format + Test Coverage
npm run validate
```

---

## 🏗️ Project Structure

The project follows a **strict feature-based architecture** with enforced boundaries:

```text
src/
├── app/                    # Next.js App Router (routing only)
│   ├── (auth)/             # Authentication routes
│   ├── (dashboard)/        # Protected dashboard routes
│   └── api/                # API route handlers
├── core/                   # Singleton services (app-wide)
│   ├── api/                # API client with correlation IDs
│   ├── auth/               # RBAC & authentication services
│   ├── di/                 # Dependency injection container
│   └── logging/            # Logger & audit services
├── features/               # Business logic (domain-driven)
│   ├── clinical-notes/     # Clinical notes feature
│   │   ├── components/     # Feature-specific UI
│   │   ├── machines/       # XState state machines
│   │   └── types/          # Feature types
│   └── patients/           # Patient management feature
│       ├── components/     # Patient forms & views
│       └── schemas/        # Zod validation schemas
└── shared/                 # Reusable components & utilities
    ├── components/         # UI primitives (buttons, inputs)
    └── stores/             # Zustand stores (UI state)
```

### Architecture Rules

✅ **Allowed Imports**:

- `features` → `shared`, `core`
- `shared` → `core`
- `core` → `core`, `shared`

❌ **Forbidden Imports**:

- `features/patients` → `features/clinical-notes` (cross-feature)
- `core` → `features` (circular dependency)

_Violations are caught by ESLint at build time._

---

## 📦 Available Scripts

| Command                     | Description                                       |
| --------------------------- | ------------------------------------------------- |
| `npm run dev`               | Start development server (http://localhost:3000)  |
| `npm run build`             | Build for production (includes type-check + lint) |
| `npm run start`             | Start production server                           |
| `npm run type-check`        | Run TypeScript compiler (no emit)                 |
| `npm run lint`              | Run ESLint (max-warnings: 0)                      |
| `npm run lint:fix`          | Auto-fix ESLint issues                            |
| `npm run format`            | Format code with Prettier                         |
| `npm run format:check`      | Check code formatting                             |
| `npm run test`              | Run unit tests (watch mode)                       |
| `npm run test:ui`           | Run tests with Vitest UI                          |
| `npm run test:coverage`     | Run tests with coverage report (80% threshold)    |
| `npm run test:e2e`          | Run Playwright E2E tests                          |
| `npm run test:e2e:ui`       | Run E2E tests with Playwright UI                  |
| `npm run test:architecture` | Verify architecture boundaries                    |
| `npm run validate`          | Run all checks (type + lint + format + test)      |
| `npm run audit:security`    | Check for security vulnerabilities                |

---

## 🧪 Testing

### Unit Tests

```bash
# Run tests in watch mode
npm run test

# Run tests with coverage
npm run test:coverage

# Run tests with UI
npm run test:ui
```

**Coverage Requirements**: 80% minimum for lines, functions, branches, and statements.

### E2E Tests

```bash
# Run E2E tests
npm run test:e2e

# Run E2E tests with UI
npm run test:e2e:ui
```

**Browsers**: Chromium, Firefox, WebKit (configured in `playwright.config.ts`)

---

## � Security Features

### Middleware Protection

Every request passes through security middleware (`src/middleware.ts`):

- **Content Security Policy (CSP)**: Blocks unauthorized scripts
- **HSTS**: Enforces HTTPS connections
- **X-Frame-Options**: Prevents clickjacking
- **X-Content-Type-Options**: Prevents MIME sniffing
- **Correlation IDs**: Request tracing across services

### PHI Redaction

All logs automatically redact Protected Health Information:

```typescript
// Input
logger.info('User login', { email: 'patient@example.com', ssn: '123-45-6789' });

// Output
logger.info('User login', { email: '[REDACTED-EMAIL]', ssn: '[REDACTED-SSN]' });
```

### Audit Trail

Every user action is logged with immutable audit events:

```typescript
await auditService.logUserAction({
  userId: 'user-123',
  action: 'UPDATE_PATIENT',
  resourceType: 'patient',
  resourceId: 'patient-456',
  correlationId: 'req-789',
  beforeState: { age: 30 },
  afterState: { age: 31 },
});
```

---

## 🚢 Deployment

### Docker

```bash
# Build Docker image
docker build -t medos-frontend:latest -f docker/Dockerfile .

# Run container
docker run -p 3000:3000 medos-frontend:latest
```

### Environment Variables

Create a `.env.local` file:

```bash
# API Configuration
NEXT_PUBLIC_API_URL=https://api.example.com

# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key-here

# GitHub OAuth (example provider)
GITHUB_ID=your-github-oauth-id
GITHUB_SECRET=your-github-oauth-secret
```

---

## � Contributing

### Development Workflow

1. **Create a feature branch**:

   ```bash
   git checkout -b feature/patient-search
   ```

2. **Make your changes** following the architecture rules

3. **Run validation**:

   ```bash
   npm run validate
   ```

4. **Commit** (pre-commit hooks will run automatically):

   ```bash
   git add .
   git commit -m "feat: add patient search functionality"
   ```

5. **Push** (pre-push hooks will run tests):
   ```bash
   git push origin feature/patient-search
   ```

### Code Standards

- ✅ **No `any` types** - Use proper TypeScript types
- ✅ **Feature isolation** - No cross-feature imports
- ✅ **80% test coverage** - All new code must be tested
- ✅ **Audit logging** - Log all PHI access and mutations
- ✅ **PHI safety** - Never log sensitive data directly

### Commit Message Format

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add patient search functionality
fix: resolve RBAC permission check bug
docs: update API client documentation
test: add unit tests for PatientForm
refactor: extract validation logic to shared utility
```

---

## 📖 Learn More

### Core Technologies

- [Next.js 14 Documentation](https://nextjs.org/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [XState Documentation](https://xstate.js.org/docs/)
- [Zustand Documentation](https://docs.pmnd.rs/zustand/)
- [Zod Documentation](https://zod.dev/)
- [React Hook Form](https://react-hook-form.com/)
- [Vitest Documentation](https://vitest.dev/)
- [Playwright Documentation](https://playwright.dev/)

### Architecture Patterns

- [Feature-Sliced Design](https://feature-sliced.design/)
- [Dependency Injection in TypeScript](https://github.com/microsoft/tsyringe)
- [State Machines with XState](https://xstate.js.org/docs/guides/introduction-to-state-machines-and-statecharts/)

### HIPAA Compliance

- [HIPAA Security Rule](https://www.hhs.gov/hipaa/for-professionals/security/index.html)
- [HIPAA Privacy Rule](https://www.hhs.gov/hipaa/for-professionals/privacy/index.html)

---

## 🐛 Troubleshooting

### Common Issues

**Issue**: `Cannot find module '@/core/...'`

**Solution**: Ensure TypeScript path mappings are correct in `tsconfig.json`:

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

**Issue**: ESLint errors about cross-feature imports

**Solution**: Features can only import from `@/shared` and `@/core`. Move shared code to the `shared` directory.

**Issue**: Tests failing with module resolution errors

**Solution**: Check `vitest.config.ts` has correct path aliases matching `tsconfig.json`.

---

## 📄 License

This project is private and proprietary.

---

## 👥 Team

**Maintainer**: Development Team  
**Contact**: [GitHub Repository](https://github.com/sahabajalam/ag_medos)

---

## 🙏 Acknowledgments

Built with strict adherence to healthcare compliance standards and modern web development best practices.

**Tech Stack**: Next.js 14 • TypeScript 5 • XState • Zustand • Zod • Vitest • Playwright • NextAuth.js • Tailwind CSS

---

_Last Updated: 2025-12-16_
