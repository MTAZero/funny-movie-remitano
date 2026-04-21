import { UserSchema } from './user.schema';

describe('UserSchema', () => {
  it('defines email and passwordHash with expected options', () => {
    const email = UserSchema.path('email');
    const passwordHash = UserSchema.path('passwordHash');
    expect(email).toBeDefined();
    expect(passwordHash).toBeDefined();
    expect(email?.isRequired).toBe(true);
    expect(passwordHash?.isRequired).toBe(true);
    expect((email as { options?: { unique?: boolean } }).options?.unique).toBe(
      true,
    );
  });

  it('enables timestamps', () => {
    expect(UserSchema.options.timestamps).toBe(true);
  });
});
