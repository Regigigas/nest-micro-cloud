import '@app/tracing/register';
import { bootstrapApplication } from '@app/common';
import { AppModule } from './app.module';

void bootstrapApplication(AppModule, {
  serviceName: 'user-service',
  title: 'Nest Micro Cloud User Service',
  description: 'User CRUD example using Prisma, Redis, and RabbitMQ',
});
