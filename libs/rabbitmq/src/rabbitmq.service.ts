import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Channel, ChannelModel, ConfirmChannel, ConsumeMessage, Options, connect } from 'amqplib';

export type EventHandler<T> = (payload: T, message: ConsumeMessage) => Promise<void>;

export interface SubscribeOptions {
  maxRetries?: number;
  retryDelayMs?: number;
  prefetch?: number;
}

@Injectable()
export class RabbitmqService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitmqService.name);
  private readonly url: string;
  private readonly exchange: string;
  private readonly defaultMaxRetries: number;
  private readonly defaultRetryDelayMs: number;
  private connection?: ChannelModel;
  private publisher?: ConfirmChannel;
  private readonly consumers: Channel[] = [];

  constructor(config: ConfigService) {
    this.url = config.get<string>('RABBITMQ_URL', 'amqp://localhost:5672');
    this.exchange = config.get<string>('RABBITMQ_EXCHANGE', 'nest.micro.events');
    this.defaultMaxRetries = config.get<number>('RABBITMQ_MAX_RETRIES', 3);
    this.defaultRetryDelayMs = config.get<number>('RABBITMQ_RETRY_DELAY_MS', 5000);
  }

  async onModuleInit(): Promise<void> {
    await this.connect();
  }

  async emit<T>(routingKey: string, payload: T, options: Options.Publish = {}): Promise<void> {
    await this.ensureConnected();
    const body = Buffer.from(JSON.stringify(payload));
    this.publisher!.publish(this.exchange, routingKey, body, {
      contentType: 'application/json',
      persistent: true,
      timestamp: Date.now(),
      ...options,
    });
    await this.publisher!.waitForConfirms();
  }

  async subscribe<T>(
    queue: string,
    routingKey: string,
    handler: EventHandler<T>,
    options: SubscribeOptions = {},
  ): Promise<void> {
    await this.ensureConnected();
    const channel = await this.connection!.createChannel();
    const retryQueue = `${queue}.retry`;
    const deadLetterExchange = `${this.exchange}.dlx`;
    const maxRetries = options.maxRetries ?? this.defaultMaxRetries;
    const retryDelayMs = options.retryDelayMs ?? this.defaultRetryDelayMs;

    await channel.assertExchange(deadLetterExchange, 'topic', { durable: true });
    await channel.assertQueue(queue, { durable: true });
    await channel.bindQueue(queue, this.exchange, routingKey);
    await channel.assertQueue(retryQueue, {
      durable: true,
      deadLetterExchange: this.exchange,
      deadLetterRoutingKey: routingKey,
      messageTtl: retryDelayMs,
    });
    await channel.assertQueue(`${queue}.dlq`, { durable: true });
    await channel.bindQueue(`${queue}.dlq`, deadLetterExchange, routingKey);
    await channel.prefetch(options.prefetch ?? 10);

    await channel.consume(queue, (message) => {
      if (!message) return;
      void (async () => {
        try {
          const payload = JSON.parse(message.content.toString('utf8')) as T;
          await handler(payload, message);
          channel.ack(message);
        } catch (error) {
          const attempts = Number(message.properties.headers?.['x-retry-count'] ?? 0);
          const publishOptions: Options.Publish = {
            contentType: 'application/json',
            persistent: true,
            headers: { ...message.properties.headers, 'x-retry-count': attempts + 1 },
          };

          if (attempts < maxRetries) {
            this.publisher!.sendToQueue(retryQueue, message.content, publishOptions);
          } else {
            this.publisher!.publish(
              deadLetterExchange,
              routingKey,
              message.content,
              publishOptions,
            );
            this.logger.error({ queue, routingKey, error }, 'Message moved to dead letter queue');
          }
          await this.publisher!.waitForConfirms();
          channel.ack(message);
        }
      })();
    });

    this.consumers.push(channel);
  }

  isReady(): boolean {
    return Boolean(this.connection && this.publisher);
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all(this.consumers.map((channel) => channel.close()));
    await this.publisher?.close();
    await this.connection?.close();
  }

  private async connect(): Promise<void> {
    this.connection = await connect(this.url);
    this.publisher = await this.connection.createConfirmChannel();
    await this.publisher.assertExchange(this.exchange, 'topic', { durable: true });
  }

  private async ensureConnected(): Promise<void> {
    if (!this.connection || !this.publisher) await this.connect();
  }
}
