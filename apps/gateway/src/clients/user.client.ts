import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CreateUserDto, UserListQueryDto, UserResponse } from '@app/contracts';
import { PaginatedData } from '@app/common';
import { TraceContextService } from '@app/tracing';
import { ServiceClient } from './service-client';

@Injectable()
export class UserClient extends ServiceClient {
  private readonly baseUrl: string;

  constructor(http: HttpService, traceContext: TraceContextService, config: ConfigService) {
    super(http, traceContext);
    this.baseUrl = config.getOrThrow<string>('USER_SERVICE_URL');
  }

  create(dto: CreateUserDto): Promise<UserResponse> {
    return this.request({ method: 'POST', url: `${this.baseUrl}/users`, data: dto });
  }

  findOne(id: string): Promise<UserResponse> {
    return this.request({ method: 'GET', url: `${this.baseUrl}/users/${encodeURIComponent(id)}` });
  }

  findAll(query: UserListQueryDto): Promise<PaginatedData<UserResponse>> {
    return this.request({ method: 'GET', url: `${this.baseUrl}/users`, params: query });
  }
}
