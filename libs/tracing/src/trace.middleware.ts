import { Injectable, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { TraceContextService } from './trace-context.service';

export const TRACE_ID_HEADER = 'x-trace-id';

@Injectable()
export class TraceMiddleware implements NestMiddleware {
  constructor(private readonly traceContext: TraceContextService) {}

  use(request: Request, response: Response, next: NextFunction): void {
    const header = request.header(TRACE_ID_HEADER);
    const traceId = header && header.length <= 128 ? header : randomUUID();

    request.headers[TRACE_ID_HEADER] = traceId;
    response.setHeader(TRACE_ID_HEADER, traceId);
    this.traceContext.run(traceId, next);
  }
}
