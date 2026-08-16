import { Global, MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { TraceContextService } from './trace-context.service';
import { TraceMiddleware } from './trace.middleware';

@Global()
@Module({
  providers: [TraceContextService, TraceMiddleware],
  exports: [TraceContextService],
})
export class TracingModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(TraceMiddleware).forRoutes('*');
  }
}
