import 'reflect-metadata';
import { container, DependencyContainer, InjectionToken } from 'tsyringe';
// import { AuthService } from '@/core/auth/auth.service';
import { LoggerService } from '@/core/logging/logger.service';
import { AuditService } from '@/core/logging/audit.service';
import { ApiClient } from '@/core/api/client';
import { RBACService } from '@/core/auth/rbac.service';

// Register all services
export function setupDI(): void {
  container.registerSingleton(LoggerService);
  container.registerSingleton(AuditService);
  // AuthService needs to be created or we might get circular dependency if we import before creation?
  // Ideally, services are classes.
  // container.registerSingleton(AuthService);

  container.register(ApiClient, {
    useFactory: (c: DependencyContainer) => {
      const auditService = c.resolve(AuditService);
      const loggerService = c.resolve(LoggerService);
      return new ApiClient(loggerService, auditService);
    },
  });

  container.registerSingleton(RBACService);
}

// Helper to resolve services
export function inject<T>(token: InjectionToken<T>): T {
  return container.resolve<T>(token);
}
