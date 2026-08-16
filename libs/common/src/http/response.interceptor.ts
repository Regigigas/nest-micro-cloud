import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, map } from 'rxjs';
import { TraceContextService } from '@app/tracing';
import { ApiResponse } from './api-response';
import { RAW_RESPONSE_KEY } from './raw-response.decorator';

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, T | ApiResponse<T>> {
  constructor(
    private readonly traceContext: TraceContextService,
    private readonly reflector: Reflector,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<T | ApiResponse<T>> {
    const isRaw = this.reflector.getAllAndOverride<boolean>(RAW_RESPONSE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isRaw) {
      return next.handle();
    }

    return next.handle().pipe(
      map((data) => ({
        code: 0,
        message: 'success',
        data,
        traceId: this.traceContext.getTraceId() ?? 'unknown',
      })),
    );
  }
}
