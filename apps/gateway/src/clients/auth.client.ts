import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoginDto, RefreshTokenDto, TokenPair } from '@app/contracts';
import { TraceContextService } from '@app/tracing';
import { ServiceClient } from './service-client';

@Injectable()
export class AuthClient extends ServiceClient {
  private readonly baseUrl: string;

  constructor(http: HttpService, traceContext: TraceContextService, config: ConfigService) {
    super(http, traceContext);
    this.baseUrl = config.getOrThrow<string>('AUTH_SERVICE_URL');
  }

  login(dto: LoginDto): Promise<TokenPair> {
    return this.request({ method: 'POST', url: `${this.baseUrl}/auth/login`, data: dto });
  }

  refresh(dto: RefreshTokenDto): Promise<TokenPair> {
    return this.request({ method: 'POST', url: `${this.baseUrl}/auth/refresh`, data: dto });
  }
}
