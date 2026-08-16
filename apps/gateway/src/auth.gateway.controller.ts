import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { LoginDto, RefreshTokenDto } from '@app/contracts';
import { Public } from '@app/common';
import { AuthClient } from './clients/auth.client';

@ApiTags('auth')
@Controller('auth')
export class AuthGatewayController {
  constructor(private readonly authClient: AuthClient) {}

  @Post('login')
  @Public()
  @ApiOperation({ summary: 'Login and issue access/refresh tokens' })
  login(@Body() dto: LoginDto) {
    return this.authClient.login(dto);
  }

  @Post('refresh')
  @Public()
  @ApiOperation({ summary: 'Refresh an access token' })
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authClient.refresh(dto);
  }
}
