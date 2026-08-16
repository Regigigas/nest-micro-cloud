import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CreateExampleDto } from '@app/contracts';
import { TraceContextService } from '@app/tracing';
import { ServiceClient } from './service-client';

export interface ExampleRecord {
  id: string;
  message: string;
  createdAt: string;
}

@Injectable()
export class ExampleClient extends ServiceClient {
  private readonly baseUrl: string;

  constructor(http: HttpService, traceContext: TraceContextService, config: ConfigService) {
    super(http, traceContext);
    this.baseUrl = config.getOrThrow<string>('EXAMPLE_SERVICE_URL');
  }

  create(dto: CreateExampleDto): Promise<ExampleRecord> {
    return this.request({ method: 'POST', url: `${this.baseUrl}/examples`, data: dto });
  }

  findAll(): Promise<ExampleRecord[]> {
    return this.request({ method: 'GET', url: `${this.baseUrl}/examples` });
  }
}
