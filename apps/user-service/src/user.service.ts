import { Injectable, Logger } from '@nestjs/common';
import { hash } from 'bcryptjs';
import { BusinessException, PaginatedData } from '@app/common';
import {
  CreateUserDto,
  ErrorCode,
  InternalUserCredentials,
  Role,
  USER_EVENTS,
  UserCreatedEvent,
  UserListQueryDto,
  UserResponse,
} from '@app/contracts';
import { PrismaService } from '@app/database';
import { RabbitmqService } from '@app/rabbitmq';
import { RedisService } from '@app/redis';
import type { User } from '@generated/prisma/client';

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly eventBus: RabbitmqService,
  ) {}

  async create(dto: CreateUserDto): Promise<UserResponse> {
    try {
      const user = await this.prisma.user.create({
        data: {
          email: dto.email.toLowerCase(),
          name: dto.name,
          passwordHash: await hash(dto.password, 12),
          roles: [Role.USER],
        },
      });
      const event: UserCreatedEvent = {
        userId: user.id,
        email: user.email,
        occurredAt: new Date().toISOString(),
      };
      await this.eventBus.emit(USER_EVENTS.CREATED, event);
      this.logger.log({ userId: user.id }, 'User created');
      return this.toResponse(user);
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new BusinessException(ErrorCode.USER_ALREADY_EXISTS, 'Email already exists');
      }
      throw error;
    }
  }

  async findOne(id: string): Promise<UserResponse> {
    const cacheKey = `user:info:${id}`;
    const cached = await this.redis.get<UserResponse>(cacheKey);
    if (cached) return cached;

    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new BusinessException(ErrorCode.USER_NOT_FOUND, 'User not found');
    const response = this.toResponse(user);
    await this.redis.set(cacheKey, response, 300);
    return response;
  }

  async findAll(query: UserListQueryDto): Promise<PaginatedData<UserResponse>> {
    const skip = (query.page - 1) * query.pageSize;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({ skip, take: query.pageSize, orderBy: { createdAt: 'desc' } }),
      this.prisma.user.count(),
    ]);
    return {
      items: items.map((user) => this.toResponse(user)),
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.ceil(total / query.pageSize),
    };
  }

  async findCredentialsByEmail(email: string): Promise<InternalUserCredentials> {
    const user = await this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) throw new BusinessException(ErrorCode.USER_NOT_FOUND, 'User not found', 404);
    return { ...this.toResponse(user), passwordHash: user.passwordHash };
  }

  private toResponse(user: User): UserResponse {
    const roles = Array.isArray(user.roles)
      ? user.roles.filter((role): role is Role => Object.values(Role).includes(role as Role))
      : [];
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      roles,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  private isUniqueConstraintError(error: unknown): error is { code: string } {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
  }
}
