import { HttpService } from '@nestjs/axios';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { isAxiosError } from 'axios';
import { firstValueFrom } from 'rxjs';
import { ApiResponse } from '@app/common';
import { InternalUserCredentials } from '@app/contracts';
import { TRACE_ID_HEADER, TraceContextService } from '@app/tracing';

@Injectable()
export class UserClient {
  private readonly baseUrl: string;

  constructor(
    private readonly http: HttpService,
    private readonly traceContext: TraceContextService,
    config: ConfigService,
  ) {
    this.baseUrl = config.getOrThrow<string>('USER_SERVICE_URL');
  }

  async findCredentialsByEmail(email: string): Promise<InternalUserCredentials | null> {
    try {
      const response = await firstValueFrom(
        this.http.get<ApiResponse<InternalUserCredentials>>(
          `${this.baseUrl}/users/internal/by-email/${encodeURIComponent(email)}`,
          { headers: { [TRACE_ID_HEADER]: this.traceContext.getTraceId() } },
        ),
      );
      return response.data.data;
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 404) return null;
      throw new ServiceUnavailableException('User service is unavailable');
    }
  }
}
