/**
 * Immutable Audit Storage Interface
 *
 * This interface defines the contract for external audit log storage.
 * Implementations MUST provide:
 * - Write-only access (no read/update/delete)
 * - Immutability guarantees (WORM - Write Once Read Many)
 * - Tamper-evident storage
 *
 * Recommended implementations:
 * - AWS S3 with Object Lock (Compliance Mode)
 * - Azure Blob Storage with Immutable Storage
 * - Blockchain-based audit trail
 * - Dedicated audit database with append-only tables
 */

export interface AuditEvent {
  eventId: string; // UUID
  timestamp: string; // ISO 8601
  userId: string;
  action: string;
  resourceType: string;
  resourceId: string;
  correlationId: string;
  beforeState?: Record<string, unknown>;
  afterState?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  // Cryptographic integrity fields
  previousEventHash?: string; // Hash of previous event (chain)
  eventHash: string; // SHA-256 hash of this event
  signature?: string; // Optional: Digital signature for non-repudiation
}

export interface IAuditStorage {
  /**
   * Store an audit event in immutable storage
   * @param event - The audit event to store
   * @returns Promise that resolves when event is persisted
   * @throws Error if storage fails or event is invalid
   */
  storeEvent(event: AuditEvent): Promise<void>;

  /**
   * Verify the integrity of the audit chain
   * @param eventId - Starting event ID to verify from
   * @returns Promise<boolean> - true if chain is valid
   */
  verifyChainIntegrity(eventId?: string): Promise<boolean>;

  /**
   * Get the hash of the last event in the chain
   * Used for chaining new events
   * @returns Promise<string | null> - Hash of last event or null if empty
   */
  getLastEventHash(): Promise<string | null>;
}

/**
 * Example S3 Implementation (Placeholder)
 *
 * export class S3AuditStorage implements IAuditStorage {
 *   constructor(private s3Client: S3Client, private bucketName: string) {}
 *
 *   async storeEvent(event: AuditEvent): Promise<void> {
 *     await this.s3Client.putObject({
 *       Bucket: this.bucketName,
 *       Key: `audit-logs/${event.eventId}.json`,
 *       Body: JSON.stringify(event),
 *       ObjectLockMode: 'COMPLIANCE',
 *       ObjectLockRetainUntilDate: new Date(Date.now() + 7 * 365 * 24 * 60 * 60 * 1000), // 7 years
 *     });
 *   }
 *
 *   async verifyChainIntegrity(eventId?: string): Promise<boolean> {
 *     // Implementation: Retrieve events and verify hash chain
 *     return true;
 *   }
 *
 *   async getLastEventHash(): Promise<string | null> {
 *     // Implementation: Query last event from S3
 *     return null;
 *   }
 * }
 */
