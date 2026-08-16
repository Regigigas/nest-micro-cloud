import '@app/tracing/register';
import { bootstrapApplication } from '@app/common';
import { AppModule } from './app.module';

void bootstrapApplication(AppModule, {
  serviceName: 'example-service',
  title: 'Nest Micro Cloud Example Service',
  description: 'Minimal service template for creating new microservices',
});
