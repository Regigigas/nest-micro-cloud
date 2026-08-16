import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CreateUserDto, UserListQueryDto } from '@app/contracts';
import { UserService } from './user.service';

@ApiTags('users')
@Controller('users')
export class UserController {
  constructor(private readonly users: UserService) {}

  @Post()
  @ApiOperation({ summary: 'Create a user' })
  create(@Body() dto: CreateUserDto) {
    return this.users.create(dto);
  }

  @Get('internal/by-email/:email')
  @ApiOperation({ summary: 'Internal credential lookup for auth-service' })
  findCredentials(@Param('email') email: string) {
    return this.users.findCredentialsByEmail(email);
  }

  @Get()
  @ApiOperation({ summary: 'List users' })
  findAll(@Query() query: UserListQueryDto) {
    return this.users.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a user by id' })
  findOne(@Param('id') id: string) {
    return this.users.findOne(id);
  }
}
