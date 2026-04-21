import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

describe('AuthService', () => {
  let service: AuthService;
  let usersService: jest.Mocked<Pick<UsersService, 'findByEmail' | 'create'>>;
  let jwtService: jest.Mocked<Pick<JwtService, 'signAsync'>>;

  beforeEach(async () => {
    usersService = {
      findByEmail: jest.fn(),
      create: jest.fn(),
    };
    jwtService = {
      signAsync: jest.fn().mockResolvedValue('signed-jwt'),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get(AuthService);
    jest.mocked(bcrypt.hash).mockResolvedValue('hashed-password' as never);
    jest.mocked(bcrypt.compare).mockResolvedValue(true as never);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('register hashes password and returns token', async () => {
    usersService.findByEmail.mockResolvedValue(null);
    usersService.create.mockResolvedValue({
      _id: { toString: () => 'user-id-1' },
      email: 'a@example.com',
      passwordHash: 'hashed-password',
    } as never);

    const result = await service.register({
      email: 'a@example.com',
      password: 'secret123',
    });

    expect(bcrypt.hash).toHaveBeenCalledWith('secret123', 10);
    expect(usersService.create).toHaveBeenCalledWith(
      'a@example.com',
      'hashed-password',
    );
    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: 'user-id-1',
      email: 'a@example.com',
    });
    expect(result).toEqual({
      access_token: 'signed-jwt',
      user: { id: 'user-id-1', email: 'a@example.com' },
    });
  });

  it('register throws when email exists', async () => {
    usersService.findByEmail.mockResolvedValue({} as never);
    await expect(
      service.register({ email: 'a@example.com', password: 'secret123' }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(usersService.create).not.toHaveBeenCalled();
  });

  it('login rejects unknown user', async () => {
    usersService.findByEmail.mockResolvedValue(null);
    await expect(
      service.login({ email: 'x@example.com', password: 'secret123' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('login rejects wrong password', async () => {
    usersService.findByEmail.mockResolvedValue({
      _id: { toString: () => 'id' },
      email: 'a@example.com',
      passwordHash: 'stored-hash',
    } as never);
    jest.mocked(bcrypt.compare).mockResolvedValue(false as never);
    await expect(
      service.login({ email: 'a@example.com', password: 'wrong' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('login returns token when password matches', async () => {
    usersService.findByEmail.mockResolvedValue({
      _id: { toString: () => 'user-id-2' },
      email: 'b@example.com',
      passwordHash: 'stored-hash',
    } as never);
    jest.mocked(bcrypt.compare).mockResolvedValue(true as never);

    const result = await service.login({
      email: 'b@example.com',
      password: 'correctpass',
    });

    expect(bcrypt.compare).toHaveBeenCalledWith('correctpass', 'stored-hash');
    expect(result.access_token).toBe('signed-jwt');
    expect(result.user).toEqual({ id: 'user-id-2', email: 'b@example.com' });
  });
});
