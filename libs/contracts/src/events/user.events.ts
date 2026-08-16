export const USER_EVENTS = {
  CREATED: 'user.created',
  UPDATED: 'user.updated',
} as const;

export interface UserCreatedEvent {
  userId: string;
  email: string;
  occurredAt: string;
}
