import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, Public, Roles, RolesGuard } from '@app/common';
import { CreateUserDto, Role, UserListQueryDto } from '@app/contracts';
import { UserClient } from './clients/user.client';

@ApiTags('users')
@Controller('users')
export class UserGatewayController {
  constructor(private readonly userClient: UserClient) {}

  @Post()
  @Public()
  @ApiOperation({ summary: 'Create a demo user' })
  create(@Body() dto: CreateUserDto) {
    return this.userClient.create(dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List users (admin only)' })
  findAll(@Query() query: UserListQueryDto) {
    return this.userClient.findAll(query);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get a user by id' })
  findOne(@Param('id') id: string) {
    return this.userClient.findOne(id);
  }
}
