import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { JwtUser } from '../types/jwt-user';

/** Exported for unit tests; used by {@link CurrentUser}. */
export function getCurrentUserFromContext(ctx: ExecutionContext): JwtUser {
  const request = ctx.switchToHttp().getRequest<{ user?: JwtUser }>();
  const user = request.user;
  if (!user) {
    throw new Error('CurrentUser used without JwtAuthGuard');
  }
  return user;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): JwtUser =>
    getCurrentUserFromContext(ctx),
);
