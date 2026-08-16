import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { CreateExampleDto, EXAMPLE_EVENTS, ExampleCreatedEvent } from '@app/contracts';
import { RabbitmqService } from '@app/rabbitmq';

export interface ExampleRecord {
  id: string;
  message: string;
  createdAt: string;
}

@Injectable()
export class ExampleService {
  private readonly records: ExampleRecord[] = [];

  constructor(private readonly eventBus: RabbitmqService) {}

  async create(dto: CreateExampleDto): Promise<ExampleRecord> {
    const record = { id: randomUUID(), message: dto.message, createdAt: new Date().toISOString() };
    this.records.push(record);
    const event: ExampleCreatedEvent = {
      exampleId: record.id,
      message: record.message,
      occurredAt: record.createdAt,
    };
    await this.eventBus.emit(EXAMPLE_EVENTS.CREATED, event);
    return record;
  }

  findAll(): ExampleRecord[] {
    return [...this.records];
  }
}
