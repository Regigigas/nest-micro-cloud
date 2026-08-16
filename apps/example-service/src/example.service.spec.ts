import { RabbitmqService } from '@app/rabbitmq';
import { ExampleService } from './example.service';

describe('ExampleService', () => {
  it('creates a record and emits an event', async () => {
    const emit = jest.fn().mockResolvedValue(undefined);
    const service = new ExampleService({ emit } as unknown as RabbitmqService);

    const record = await service.create({ message: 'hello' });

    expect(record.message).toBe('hello');
    expect(service.findAll()).toEqual([record]);
    expect(emit).toHaveBeenCalledWith(
      'example.created',
      expect.objectContaining({ exampleId: record.id }),
    );
  });
});
