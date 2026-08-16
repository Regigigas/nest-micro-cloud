import { Module } from '@nestjs/common';
import { AppConfigModule } from '@app/config';
import { DatabaseModule } from '@app/database';
import { HealthModule } from '@app/health';
import { createLoggerModule } from '@app/logger';
import { RabbitmqModule } from '@app/rabbitmq';
import { RedisModule } from '@app/redis';
import { TracingModule } from '@app/tracing';
import { UserController } from './user.controller';
import { UserService } from './user.service';

@Module({
  imports: [
    AppConfigModule.forRoot({ serviceName: 'user-service', port: 3002, database: true }),
    createLoggerModule('user-service'),
    TracingModule,
    DatabaseModule,
    RedisModule,
    RabbitmqModule,
    HealthModule.forRoot({ database: true }),
  ],
  controllers: [UserController],
  providers: [UserService],
})
export class AppModule {}
