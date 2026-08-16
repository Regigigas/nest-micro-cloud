import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { JwtPayload } from '@app/contracts';
import type { Request } from 'express';

type AuthenticatedRequest = Request & { user?: JwtPayload };

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): JwtPayload | undefined =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().user,
);
