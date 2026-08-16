import { DynamicModule, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import Joi from 'joi';

export interface AppConfigOptions {
  serviceName: string;
  port: number;
  database?: boolean;
  jwt?: boolean;
  upstreams?: boolean;
  userService?: boolean;
}

@Module({})
export class AppConfigModule {
  static forRoot(options: AppConfigOptions): DynamicModule {
    const schema = Joi.object({
      NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
      SERVICE_NAME: Joi.string().default(options.serviceName),
      PORT: Joi.number().port().default(options.port),
      LOG_LEVEL: Joi.string()
        .valid('fatal', 'error', 'warn', 'info', 'debug', 'trace')
        .default('info'),
      DATABASE_URL: options.database
        ? Joi.string()
            .uri({ scheme: ['mysql'] })
            .required()
        : Joi.string().optional(),
      DATABASE_CONNECTION_LIMIT: Joi.number().integer().min(1).max(100).default(10),
      REDIS_HOST: Joi.string().default('localhost'),
      REDIS_PORT: Joi.number().port().default(6379),
      REDIS_PASSWORD: Joi.string().allow('').optional(),
      REDIS_DB: Joi.number().integer().min(0).default(0),
      RABBITMQ_URL: Joi.string()
        .uri({ scheme: ['amqp', 'amqps'] })
        .default('amqp://localhost:5672'),
      RABBITMQ_EXCHANGE: Joi.string().default('nest.micro.events'),
      RABBITMQ_RETRY_DELAY_MS: Joi.number().integer().min(100).default(5000),
      RABBITMQ_MAX_RETRIES: Joi.number().integer().min(0).max(20).default(3),
      JWT_SECRET: options.jwt ? Joi.string().min(32).required() : Joi.string().optional(),
      JWT_EXPIRES_IN: Joi.string().default('15m'),
      JWT_REFRESH_SECRET: options.jwt ? Joi.string().min(32).required() : Joi.string().optional(),
      JWT_REFRESH_EXPIRES_IN: Joi.string().default('7d'),
      AUTH_SERVICE_URL: options.upstreams ? Joi.string().uri().required() : Joi.string().optional(),
      USER_SERVICE_URL:
        options.upstreams || options.userService
          ? Joi.string().uri().required()
          : Joi.string().optional(),
      EXAMPLE_SERVICE_URL: options.upstreams
        ? Joi.string().uri().required()
        : Joi.string().optional(),
      THROTTLE_TTL_MS: Joi.number().integer().min(1000).default(60000),
      THROTTLE_LIMIT: Joi.number().integer().min(1).default(100),
      OTEL_ENABLED: Joi.boolean().truthy('true').falsy('false').default(false),
      OTEL_EXPORTER_OTLP_ENDPOINT: Joi.string().uri().default('http://localhost:4318/v1/traces'),
    });

    return {
      module: AppConfigModule,
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          cache: true,
          expandVariables: true,
          envFilePath: [`.env.${process.env.NODE_ENV ?? 'development'}`, '.env'],
          validationSchema: schema,
          validationOptions: { allowUnknown: true, abortEarly: false },
        }),
      ],
      exports: [ConfigModule],
    };
  }
}
