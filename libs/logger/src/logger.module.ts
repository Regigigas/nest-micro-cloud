import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { LoggerModule } from 'nestjs-pino';
import { TRACE_ID_HEADER } from '@app/tracing';

export function createLoggerModule(serviceName: string) {
  return LoggerModule.forRootAsync({
    inject: [ConfigService],
    useFactory: (config: ConfigService) => ({
      pinoHttp: {
        level: config.get<string>('LOG_LEVEL', 'info'),
        genReqId: (request, response) => {
          const incoming = request.headers[TRACE_ID_HEADER];
          const traceId = typeof incoming === 'string' ? incoming : randomUUID();
          request.headers[TRACE_ID_HEADER] = traceId;
          response.setHeader(TRACE_ID_HEADER, traceId);
          return traceId;
        },
        customProps: (request) => ({
          service: serviceName,
          traceId: request.headers[TRACE_ID_HEADER],
        }),
        redact: {
          paths: [
            'req.headers.authorization',
            'req.body.password',
            'req.body.refreshToken',
            'password',
            'passwordHash',
            'accessToken',
            'refreshToken',
          ],
          censor: '[REDACTED]',
        },
      },
    }),
  });
}
