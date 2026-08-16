import '@app/tracing/register';
import { bootstrapApplication } from '@app/common';
import { AppModule } from './app.module';

void bootstrapApplication(AppModule, {
  serviceName: 'auth-service',
  title: 'Nest Micro Cloud Auth Service',
  description: 'JWT authentication and token refresh service',
});
