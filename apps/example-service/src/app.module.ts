import { Module } from '@nestjs/common';
import { AppConfigModule } from '@app/config';
import { HealthModule } from '@app/health';
import { createLoggerModule } from '@app/logger';
import { RabbitmqModule } from '@app/rabbitmq';
import { TracingModule } from '@app/tracing';
import { ExampleController } from './example.controller';
import { ExampleService } from './example.service';

@Module({
  imports: [
    AppConfigModule.forRoot({ serviceName: 'example-service', port: 3003 }),
    createLoggerModule('example-service'),
    TracingModule,
    RabbitmqModule,
    HealthModule.forRoot(),
  ],
  controllers: [ExampleController],
  providers: [ExampleService],
})
export class AppModule {}
