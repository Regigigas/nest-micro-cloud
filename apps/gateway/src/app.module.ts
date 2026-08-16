import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { SecurityModule } from '@app/common';
import { AppConfigModule } from '@app/config';
import { HealthModule } from '@app/health';
import { createLoggerModule } from '@app/logger';
import { TracingModule } from '@app/tracing';
import { AuthGatewayController } from './auth.gateway.controller';
import { AuthClient } from './clients/auth.client';
import { ExampleClient } from './clients/example.client';
import { UserClient } from './clients/user.client';
import { ExampleGatewayController } from './example.gateway.controller';
import { UserGatewayController } from './user.gateway.controller';

@Module({
  imports: [
    AppConfigModule.forRoot({ serviceName: 'gateway', port: 3000, jwt: true, upstreams: true }),
    createLoggerModule('gateway'),
    TracingModule,
    SecurityModule,
    HttpModule.register({ timeout: 5000, maxRedirects: 0 }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: config.get<number>('THROTTLE_TTL_MS', 60000),
          limit: config.get<number>('THROTTLE_LIMIT', 100),
        },
      ],
    }),
    HealthModule.forRoot(),
  ],
  controllers: [AuthGatewayController, UserGatewayController, ExampleGatewayController],
  providers: [
    AuthClient,
    UserClient,
    ExampleClient,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
