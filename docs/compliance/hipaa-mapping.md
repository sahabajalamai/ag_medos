# HIPAA Compliance Mapping

| HIPAA Requirement                   | Technical Implementation                  | File/Module                                                                 |
| ----------------------------------- | ----------------------------------------- | --------------------------------------------------------------------------- |
| **Access Control**                  | RBAC Service, ProtectedRoute, NextAuth    | `src/core/auth/rbac.service.ts`, `src/shared/components/ProtectedRoute.tsx` |
| **Audit Controls**                  | Immutable Audit Logs, Correlation IDs     | `src/core/logging/audit.service.ts`, `src/core/api/client.ts`               |
| **Integrity**                       | Hash checks (integrity), CI/CD validation | `.github/workflows/ci.yml`, `scripts/validate-integrity.js`                 |
| **Person or Entity Authentication** | MFA (via Auth Provider), Session timeouts | `src/app/api/auth/[...nextauth]/route.ts`                                   |
| **Transmission Security**           | HSTS (Middleware), TLS (Deployment)       | `src/middleware.ts`, `next.config.mjs`                                      |
| **PHI Redaction**                   | Logger Service auto-sanitization          | `src/core/logging/logger.service.ts`                                        |
