import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { compare } from 'bcryptjs';
import { JwtPayload, LoginDto, RefreshTokenDto, TokenPair } from '@app/contracts';
import { UserClient } from './user.client';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UserClient,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(dto: LoginDto): Promise<TokenPair> {
    const user = await this.users.findCredentialsByEmail(dto.email.toLowerCase());
    if (!user || !user.isActive || !(await compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.issueTokens(user.id, user.email, user.roles);
  }

  async refresh(dto: RefreshTokenDto): Promise<TokenPair> {
    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(dto.refreshToken, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
      if (payload.type !== 'refresh') throw new UnauthorizedException('Invalid token type');
      return this.issueTokens(payload.sub, payload.email, payload.roles);
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  private async issueTokens(userId: string, email: string, roles: string[]): Promise<TokenPair> {
    const common = { sub: userId, email, roles };
    const accessOptions: JwtSignOptions = {
      secret: this.config.getOrThrow<string>('JWT_SECRET'),
      expiresIn: this.config.getOrThrow<string>('JWT_EXPIRES_IN') as JwtSignOptions['expiresIn'],
    };
    const refreshOptions: JwtSignOptions = {
      secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.config.getOrThrow<string>(
        'JWT_REFRESH_EXPIRES_IN',
      ) as JwtSignOptions['expiresIn'],
    };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync({ ...common, type: 'access' } satisfies JwtPayload, accessOptions),
      this.jwt.signAsync({ ...common, type: 'refresh' } satisfies JwtPayload, refreshOptions),
    ]);
    return { accessToken, refreshToken };
  }
}
