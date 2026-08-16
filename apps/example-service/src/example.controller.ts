import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CreateExampleDto } from '@app/contracts';
import { ExampleService } from './example.service';

@ApiTags('examples')
@Controller('examples')
export class ExampleController {
  constructor(private readonly examples: ExampleService) {}

  @Post()
  @ApiOperation({ summary: 'Create a template record and publish example.created' })
  create(@Body() dto: CreateExampleDto) {
    return this.examples.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List in-memory template records' })
  findAll() {
    return this.examples.findAll();
  }
}
