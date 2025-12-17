import { injectable } from 'tsyringe';
import { LoggerService } from '@/core/logging/logger.service';
import { AuditService } from '@/core/logging/audit.service';

export interface ApiResponse<T> {
  data: T;
  status: number;
  headers: Headers;
}

export interface ApiError {
  message: string;
  code: string;
  status: number;
  correlationId: string;
}

@injectable()
export class ApiClient {
  private baseUrl: string;
  private correlationIdCounter = 0;

  constructor(
    private logger: LoggerService,
    private audit: AuditService
  ) {
    this.baseUrl = process.env['NEXT_PUBLIC_API_URL'] || '';
  }

  private generateCorrelationId(): string {
    return `${Date.now()}-${++this.correlationIdCounter}`;
  }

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

  async get<T>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  async post<T>(endpoint: string, body: unknown): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async put<T>(endpoint: string, body: unknown): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  }

  async delete<T>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}
