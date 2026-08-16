export const EXAMPLE_EVENTS = {
  CREATED: 'example.created',
} as const;

export interface ExampleCreatedEvent {
  exampleId: string;
  message: string;
  occurredAt: string;
}
