import { ExecutionContext } from '@nestjs/common';
import {
  CurrentUser,
  getCurrentUserFromContext,
} from './current-user.decorator';

describe('getCurrentUserFromContext', () => {
  const mockCtx = (user?: {
    userId: string;
    email: string;
  }): ExecutionContext =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    }) as ExecutionContext;

  it('returns user from the request', () => {
    const u = { userId: 'u1', email: 'a@b.com' };
    expect(getCurrentUserFromContext(mockCtx(u))).toEqual(u);
  });

  it('throws when user is missing', () => {
    expect(() => getCurrentUserFromContext(mockCtx(undefined))).toThrow(
      'CurrentUser used without JwtAuthGuard',
    );
  });
});

describe('CurrentUser', () => {
  it('is a param decorator', () => {
    expect(CurrentUser).toBeDefined();
  });
});
