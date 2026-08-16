import '@app/tracing/register';
import { bootstrapApplication } from '@app/common';
import { AppModule } from './app.module';

void bootstrapApplication(AppModule, {
  serviceName: 'gateway',
  title: 'Nest Micro Cloud Gateway',
  description: 'Public API gateway for Nest Micro Cloud',
});
