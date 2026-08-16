import { INestApplication, Type, ValidationPipe } from '@nestjs/common';
import { NestFactory, Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import { GlobalExceptionFilter } from './errors/global-exception.filter';
import { ResponseInterceptor } from './http/response.interceptor';
import { TraceContextService } from '@app/tracing';

export interface BootstrapOptions {
  serviceName: string;
  title: string;
  description: string;
  swaggerPath?: string;
}

export async function bootstrapApplication(
  rootModule: Type<unknown>,
  options: BootstrapOptions,
): Promise<INestApplication> {
  const app = await NestFactory.create(rootModule, { bufferLogs: true });
  const config = app.get(ConfigService);
  const logger = app.get(Logger);
  const traceContext = app.get(TraceContextService);
  const reflector = app.get(Reflector);

  app.useLogger(logger);
  app.enableShutdownHooks();
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }),
  );
  app.useGlobalFilters(new GlobalExceptionFilter(traceContext));
  app.useGlobalInterceptors(new ResponseInterceptor(traceContext, reflector));
  app.enableCors();

  const swaggerConfig = new DocumentBuilder()
    .setTitle(options.title)
    .setDescription(options.description)
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup(options.swaggerPath ?? 'docs', app, document);

  await app.listen(config.getOrThrow<number>('PORT'), '0.0.0.0');
  logger.log(`${options.serviceName} listening on port ${config.getOrThrow<number>('PORT')}`);
  return app;
}
