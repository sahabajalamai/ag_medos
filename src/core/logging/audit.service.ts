import { injectable } from 'tsyringe';
import { createHash } from 'crypto';

import type { AuditEvent, IAuditStorage } from './audit-storage.interface';

/**
 * ⚠️ CRITICAL SECURITY NOTICE ⚠️
 *
 * FRONTEND AUDIT EMIT-ONLY
 *
 * This service emits audit events from the frontend but IS NOT AUTHORITATIVE.
 *
 * Frontend logs can be:
 * - Bypassed by malicious users
 * - Tampered with in browser DevTools
 * - Blocked by network issues
 * - Suppressed by compromised frontend code
 *
 * Frontend Responsibility:
 * - Emit audit events to backend API
 * - Generate correlation IDs for tracing
 * - Provide user context (user ID, action, resource)
 * - Compute event hashes for integrity hints
 *
 * Backend Responsibility (MANDATORY):
 * 1. Backend MUST independently log all security-relevant events
 * 2. Backend audit logs MUST be stored in immutable storage (S3 Object Lock, WORM)
 * 3. Discrepancies between frontend/backend logs MUST trigger alerts
 * 4. Backend logs are the ONLY source of truth for compliance audits
 * 5. Backend MUST validate all audit events (user identity, timestamp, etc.)
 * 6. Backend MUST implement hash chaining for tamper-evidence
 * 7. Backend MUST prevent tampering and deletion
 *
 * Why Frontend Cannot Be Authoritative:
 * - Compromised frontend can suppress events
 * - Malicious employee can modify client code
 * - Browser storage is not tamper-proof
 * - Network failures can drop events
 * - Client-side code can be bypassed entirely
 *
 * COMPLIANCE IMPLICATIONS:
 * - HIPAA §164.312(b): Backend logs satisfy audit control requirements
 * - SOC 2 CC7.2: Frontend logs provide UX audit trail, NOT compliance evidence
 * - ISO 27001 A.12.4.1: Backend logs provide non-repudiable event logging
 * - FDA 21 CFR Part 11: Backend logs provide electronic record integrity
 *
 * AUDITOR VERIFICATION:
 * - Frontend code: Shows intent to audit
 * - Backend code: Shows actual audit enforcement
 * - Storage: Shows immutable audit trail (S3 Object Lock, etc.)
 */

@injectable()
export class AuditService {
  // In-memory cache for correlation ONLY (not source of truth)
  private lastEventHash: string | null = null;

  // External immutable storage (injected in production)
  private storage: IAuditStorage | null = null;

  /**
   * Set external audit storage
   * In production, inject S3/Azure/Blockchain storage
   */
  setStorage(storage: IAuditStorage): void {
    this.storage = storage;
  }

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

  /**
   * EMIT audit event to backend (WRITE-ONLY)
   *
   * SECURITY CRITICAL:
   * - This method EMITS events, it does NOT store them authoritatively
   * - Backend MUST validate, hash-chain, and store in WORM storage
   * - Frontend cannot be trusted for audit integrity
   * - A compromised frontend can suppress events
   *
   * Backend Validation Required:
   * 1. Verify user identity from session (not from event)
   * 2. Validate timestamp is recent (prevent replay)
   * 3. Verify correlation ID matches request
   * 4. Hash-chain event with previous event
   * 5. Store in immutable storage (S3 Object Lock, etc.)
   */
  async logUserAction(params: {
    userId: string;
    action: string;
    resourceType: string;
    resourceId: string;
    correlationId: string;
    beforeState?: Record<string, unknown>;
    afterState?: Record<string, unknown>;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<void> {
    // Get hash of previous event for chaining (frontend hint only)
    const previousEventHash = this.storage
      ? await this.storage.getLastEventHash()
      : this.lastEventHash;

    // Create event without hash first (conditionally add previousEventHash)
    const eventWithoutHash: Omit<AuditEvent, 'eventHash'> = {
      eventId: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      ...(previousEventHash ? { previousEventHash } : {}),
      ...params,
    };

    // Compute hash of event data
    const eventHash = this.computeEventHash(eventWithoutHash);

    // Final event with hash
    const auditEvent: AuditEvent = {
      ...eventWithoutHash,
      eventHash,
    };

    // EMIT to backend (not store locally)
    if (this.storage) {
      // Production: Send to backend API
      await this.storage.storeEvent(auditEvent);
    } else {
      // Development: Log to console with WARNING
      console.warn(
        '[AUDIT EMIT] No backend configured. Event emitted to console only:'
      );
      console.warn('[AUDIT EMIT] PRODUCTION MUST USE BACKEND STORAGE');
      console.log('[AUDIT]', JSON.stringify(auditEvent, null, 2));
    }

    // Update last event hash for chaining hint
    this.lastEventHash = eventHash;
  }

  /**
   * Log an API call with audit trail
   */
  async logApiCall(params: {
    endpoint: string;
    method: string;
    status: number;
    correlationId: string;
    timestamp: string;
    userId?: string;
  }): Promise<void> {
    await this.logUserAction({
      userId: params.userId || 'system',
      action: `API_${params.method}_${params.status}`,
      resourceType: 'api',
      resourceId: params.endpoint,
      correlationId: params.correlationId,
      afterState: {
        endpoint: params.endpoint,
        method: params.method,
        status: params.status,
        timestamp: params.timestamp,
      },
    });
  }

  /**
   * Verify integrity of audit chain
   * Returns true if all events are properly chained and hashes are valid
   *
   * NOTE: This verification is BACKEND-ONLY
   * Frontend cannot be trusted to verify its own audit logs
   */
  async verifyIntegrity(): Promise<boolean> {
    if (!this.storage) {
      console.warn('[AUDIT] No storage configured. Cannot verify integrity.');
      return false;
    }

    return await this.storage.verifyChainIntegrity();
  }
}
