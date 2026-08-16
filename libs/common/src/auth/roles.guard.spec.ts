import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@app/contracts';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  it('allows a user with a required role', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue([Role.ADMIN]) };
    const context = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ user: { roles: [Role.ADMIN] } }),
      }),
    } as unknown as ExecutionContext;

    expect(new RolesGuard(reflector as unknown as Reflector).canActivate(context)).toBe(true);
  });
});
