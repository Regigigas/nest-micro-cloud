import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ErrorCode } from '@app/contracts';
import { TraceContextService } from '@app/tracing';
import { BusinessException } from './business.exception';

interface ErrorBody {
  code: number;
  message: string;
  data: null;
  traceId: string;
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  constructor(private readonly traceContext: TraceContextService) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const request = http.getRequest<Request>();
    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const traceId = this.traceContext.getTraceId() ?? 'unknown';

    const body: ErrorBody = {
      code: this.resolveCode(exception, status),
      message: this.resolveMessage(exception, status),
      data: null,
      traceId,
    };

    if (status >= 500) {
      this.logger.error(
        { traceId, method: request.method, path: request.url, exception },
        'Unhandled request error',
      );
    }

    response.status(status).json(body);
  }

  private resolveCode(exception: unknown, status: number): number {
    if (exception instanceof BusinessException) return exception.code;
    if (status === 400) return ErrorCode.VALIDATION_ERROR;
    if (status === 401) return ErrorCode.UNAUTHORIZED;
    if (status === 403) return ErrorCode.FORBIDDEN;
    return ErrorCode.SYSTEM_ERROR;
  }

  private resolveMessage(exception: unknown, status: number): string {
    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      if (typeof response === 'string') return response;
      if (typeof response === 'object' && response !== null && 'message' in response) {
        const message = response.message;
        return Array.isArray(message) ? message.join('; ') : String(message);
      }
    }
    return status >= 500 ? 'Internal server error' : 'Request failed';
  }
}
