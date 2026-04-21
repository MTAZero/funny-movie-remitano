import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import type { JwtUser } from './types/jwt-user';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: jest.Mocked<Pick<AuthService, 'register' | 'login'>>;

  beforeEach(async () => {
    authService = {
      register: jest.fn(),
      login: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    controller = module.get(AuthController);
  });

  it('register forwards to AuthService.register', async () => {
    const dto = { email: 'new@example.com', password: 'secret12345' };
    const result = {
      access_token: 'jwt',
      user: { id: 'id', email: dto.email },
    };
    authService.register.mockResolvedValue(result);

    await expect(controller.register(dto)).resolves.toEqual(result);
    expect(authService.register).toHaveBeenCalledWith(dto);
  });

  it('login forwards to AuthService.login', async () => {
    const dto = { email: 'x@example.com', password: 'pwd' };
    const result = {
      access_token: 'jwt',
      user: { id: 'id', email: dto.email },
    };
    authService.login.mockResolvedValue(result);

    await expect(controller.login(dto)).resolves.toEqual(result);
    expect(authService.login).toHaveBeenCalledWith(dto);
  });

  it('me returns id and email from CurrentUser argument', () => {
    const user: JwtUser = { userId: 'obj-id', email: 'me@example.com' };
    expect(controller.me(user)).toEqual({
      id: 'obj-id',
      email: 'me@example.com',
    });
  });
});
