// Injection tokens for better type safety
export const INJECTION_TOKENS = {
  AuthService: Symbol('AuthService'),
  LoggerService: Symbol('LoggerService'),
  AuditService: Symbol('AuditService'),
  ApiClient: Symbol('ApiClient'),
} as const;
