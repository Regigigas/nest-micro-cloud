import { Controller, Get, Inject, Optional } from '@nestjs/common';
import { HealthCheck, HealthCheckService, HealthIndicatorResult } from '@nestjs/terminus';
import { RawResponse } from '@app/common';
import { PrismaService } from '@app/database';
import { RabbitmqService } from '@app/rabbitmq';
import { RedisService } from '@app/redis';
import { HEALTH_OPTIONS, HealthModuleOptions } from './health.tokens';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly redis: RedisService,
    private readonly rabbitmq: RabbitmqService,
    @Inject(HEALTH_OPTIONS) private readonly options: HealthModuleOptions,
    @Optional() private readonly prisma?: PrismaService,
  ) {}

  @Get()
  @HealthCheck()
  @RawResponse()
  check() {
    const indicators: Array<() => Promise<HealthIndicatorResult>> = [
      () => Promise.resolve({ service: { status: 'up' } }),
      async () => ({ redis: { status: (await this.redis.ping()) === 'PONG' ? 'up' : 'down' } }),
      () => Promise.resolve({ rabbitmq: { status: this.rabbitmq.isReady() ? 'up' : 'down' } }),
    ];

    if (this.options.database && this.prisma) {
      indicators.push(async () => {
        await this.prisma!.$queryRaw`SELECT 1`;
        return { database: { status: 'up' } };
      });
    }

    return this.health.check(indicators);
  }
}
