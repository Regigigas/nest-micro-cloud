import { HttpService } from '@nestjs/axios';
import { BadGatewayException } from '@nestjs/common';
import { AxiosRequestConfig, isAxiosError } from 'axios';
import { firstValueFrom } from 'rxjs';
import { ApiResponse, BusinessException } from '@app/common';
import { TRACE_ID_HEADER, TraceContextService } from '@app/tracing';

export abstract class ServiceClient {
  protected constructor(
    private readonly http: HttpService,
    private readonly traceContext: TraceContextService,
  ) {}

  protected async request<T>(config: AxiosRequestConfig): Promise<T> {
    const traceId = this.traceContext.getTraceId();
    try {
      const response = await firstValueFrom(
        this.http.request<ApiResponse<T>>({
          ...config,
          headers: { ...config.headers, ...(traceId ? { [TRACE_ID_HEADER]: traceId } : {}) },
        }),
      );
      return response.data.data;
    } catch (error) {
      if (isAxiosError<unknown>(error) && error.response) {
        const body = error.response.data;
        if (this.isErrorResponse(body)) {
          throw new BusinessException(body.code, body.message, error.response.status);
        }
      }
      throw new BadGatewayException('Internal service is unavailable');
    }
  }

  private isErrorResponse(value: unknown): value is { code: number; message: string } {
    return (
      typeof value === 'object' &&
      value !== null &&
      'code' in value &&
      typeof value.code === 'number' &&
      'message' in value &&
      typeof value.message === 'string'
    );
  }
}
