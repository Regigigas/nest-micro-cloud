import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '@app/common';
import { CreateExampleDto } from '@app/contracts';
import { ExampleClient } from './clients/example.client';

@ApiTags('examples')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('examples')
export class ExampleGatewayController {
  constructor(private readonly exampleClient: ExampleClient) {}

  @Post()
  @ApiOperation({ summary: 'Create an in-memory example record' })
  create(@Body() dto: CreateExampleDto) {
    return this.exampleClient.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List example records' })
  findAll() {
    return this.exampleClient.findAll();
  }
}
