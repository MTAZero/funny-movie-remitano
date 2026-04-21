import { ConfigService } from '@nestjs/config';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy', () => {
  it('validate maps JWT payload to JwtUser', () => {
    const config = {
      getOrThrow: jest
        .fn()
        .mockReturnValue('test-secret-min-32-characters-long'),
    } as unknown as ConfigService;

    const strategy = new JwtStrategy(config);

    expect(
      strategy.validate({ sub: 'user-id-9', email: 'subj@example.com' }),
    ).toEqual({
      userId: 'user-id-9',
      email: 'subj@example.com',
    });
  });
});
