import { injectable } from 'tsyringe';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
  level: LogLevel;
  message: string;
  context?: Record<string, unknown>;
  timestamp: string;
  correlationId?: string;
}

@injectable()
export class LoggerService {
  private sanitize(data: unknown): unknown {
    // Remove PHI before logging
    const phi_patterns = [
      /ssn|social.*security/i,
      /date.*birth|dob/i,
      /medical.*record|mrn/i,
      /phone|email/i,
    ];

    if (typeof data === 'string') {
      // Check if string contains PHI patterns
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
        // Check if key suggests PHI
        const containsPHI = phi_patterns.some((pattern) => pattern.test(key));
        sanitized[key] = containsPHI ? '[REDACTED-PHI]' : this.sanitize(value);
      }
      return sanitized;
    }

    return data;
  }

  private log(
    level: LogLevel,
    message: string,
    context?: Record<string, unknown>
  ): void {
    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date().toISOString(),
    };

    if (context) {
      entry.context = this.sanitize(context) as Record<string, unknown>;
    }

    // In production, send to logging service (Sentry, DataDog, etc.)
    if (process.env.NODE_ENV === 'production') {
      // Send to external logging service
      this.sendToExternalSystem(entry);
    } else {
      console[level](message, entry.context);
    }
  }

  private sendToExternalSystem(entry: LogEntry): void {
    // Placeholder for Datadog/Splunk
    if (process.env.NODE_ENV === 'production') {
      // e.g. send(entry);
      void entry;
    }
  }

  debug(message: string, context?: Record<string, unknown>): void {
    this.log('debug', message, context);
  }

  info(message: string, context?: Record<string, unknown>): void {
    this.log('info', message, context);
  }

  warn(message: string, context?: Record<string, unknown>): void {
    this.log('warn', message, context);
  }

  error(message: string, context?: Record<string, unknown>): void {
    this.log('error', message, context);
  }
}
