import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AppConfigModule } from '@app/config';
import { HealthModule } from '@app/health';
import { createLoggerModule } from '@app/logger';
import { TracingModule } from '@app/tracing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UserClient } from './user.client';

@Module({
  imports: [
    AppConfigModule.forRoot({
      serviceName: 'auth-service',
      port: 3001,
      jwt: true,
      userService: true,
    }),
    createLoggerModule('auth-service'),
    TracingModule,
    JwtModule.register({}),
    HttpModule.register({ timeout: 5000, maxRedirects: 0 }),
    HealthModule.forRoot(),
  ],
  controllers: [AuthController],
  providers: [AuthService, UserClient],
})
export class AppModule {}
