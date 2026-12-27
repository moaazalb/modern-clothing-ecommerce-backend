import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { DataSource, EntityManager } from 'typeorm';
import * as bcrypt from 'bcrypt';

import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { SessionsService } from '../sessions/sessions.service';
import { TokenService } from './token.service';
import { User, UserRole } from '../users/entities/user.entity';

describe('AuthService', () => {
  let service: AuthService;

  const usersServiceMock = {
    findByEmailForAuth: jest.fn(),
  };

  const tokenServiceMock = {
    signAccessToken: jest.fn(),
    signRefreshToken: jest.fn(),
    hashRefreshToken: jest.fn(),
  };

  const sessionsServiceMock = {
    createSession: jest.fn(),
    pruneExcessSessions: jest.fn(),
  };

  const dataSourceMock = {
    transaction: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    dataSourceMock.transaction.mockImplementation(
      async (callback: (manager: EntityManager) => Promise<unknown>) =>
        callback({} as EntityManager),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: usersServiceMock,
        },
        {
          provide: TokenService,
          useValue: tokenServiceMock,
        },
        {
          provide: DataSource,
          useValue: dataSourceMock,
        },
        {
          provide: SessionsService,
          useValue: sessionsServiceMock,
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue(undefined),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should login successfully and create a session', async () => {
    const password = 'Password123!';
    const passwordHash = await bcrypt.hash(password, 4);

    const user = {
      id: 'user-uuid',
      firstName: 'Test',
      lastName: 'User',
      email: 'test@example.com',
      password: passwordHash,
      avatar: null,
      role: UserRole.CUSTOMER,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as User;

    usersServiceMock.findByEmailForAuth.mockResolvedValue(user);

    tokenServiceMock.signAccessToken.mockResolvedValue('access-token');
    tokenServiceMock.signRefreshToken.mockResolvedValue('refresh-token');
    tokenServiceMock.hashRefreshToken.mockReturnValue('hashed-refresh-token');

    sessionsServiceMock.createSession.mockResolvedValue({});
    sessionsServiceMock.pruneExcessSessions.mockResolvedValue(0);

    const result = await service.login(
      {
        email: ' TEST@EXAMPLE.COM ',
        password,
      },
      {
        userAgent: 'Test Browser',
        ipAddress: '127.0.0.1',
      },
    );

    expect(result.accessToken).toBe('access-token');
    expect(result.refreshToken).toBe('refresh-token');
    expect(result.user.email).toBe('test@example.com');

    expect(usersServiceMock.findByEmailForAuth).toHaveBeenCalledWith(
      'test@example.com',
    );

    expect(sessionsServiceMock.createSession).toHaveBeenCalledTimes(1);
    expect(sessionsServiceMock.pruneExcessSessions).toHaveBeenCalledTimes(1);
    expect(dataSourceMock.transaction).toHaveBeenCalledTimes(1);

    expect(result.user).not.toHaveProperty('password');
  });

  it('should reject login with an incorrect password', async () => {
    const passwordHash = await bcrypt.hash('CorrectPassword123!', 4);

    const user = {
      id: 'user-uuid',
      firstName: 'Test',
      lastName: 'User',
      email: 'test@example.com',
      password: passwordHash,
      avatar: null,
      role: UserRole.CUSTOMER,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as User;

    usersServiceMock.findByEmailForAuth.mockResolvedValue(user);

    await expect(
      service.login(
        {
          email: 'test@example.com',
          password: 'WrongPassword123!',
        },
        {
          userAgent: 'Test Browser',
          ipAddress: '127.0.0.1',
        },
      ),
    ).rejects.toThrow('Invalid email or password.');

    expect(dataSourceMock.transaction).not.toHaveBeenCalled();
    expect(sessionsServiceMock.createSession).not.toHaveBeenCalled();
    expect(tokenServiceMock.signAccessToken).not.toHaveBeenCalled();
    expect(tokenServiceMock.signRefreshToken).not.toHaveBeenCalled();
  });

  it('should reject login when the user does not exist', async () => {
    usersServiceMock.findByEmailForAuth.mockResolvedValue(null);

    await expect(
      service.login(
        {
          email: 'unknown@example.com',
          password: 'Password123!',
        },
        {
          userAgent: 'Test Browser',
          ipAddress: '127.0.0.1',
        },
      ),
    ).rejects.toThrow('Invalid email or password.');

    expect(usersServiceMock.findByEmailForAuth).toHaveBeenCalledWith(
      'unknown@example.com',
    );

    expect(dataSourceMock.transaction).not.toHaveBeenCalled();
    expect(sessionsServiceMock.createSession).not.toHaveBeenCalled();
    expect(tokenServiceMock.signAccessToken).not.toHaveBeenCalled();
    expect(tokenServiceMock.signRefreshToken).not.toHaveBeenCalled();
  });

  it('should reject login when the user account is inactive', async () => {
    const password = 'Password123!';
    const passwordHash = await bcrypt.hash(password, 4);

    const user = {
      id: 'user-uuid',
      firstName: 'Test',
      lastName: 'User',
      email: 'test@example.com',
      password: passwordHash,
      avatar: null,
      role: UserRole.CUSTOMER,
      isActive: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as User;

    usersServiceMock.findByEmailForAuth.mockResolvedValue(user);

    await expect(
      service.login(
        {
          email: 'test@example.com',
          password,
        },
        {
          userAgent: 'Test Browser',
          ipAddress: '127.0.0.1',
        },
      ),
    ).rejects.toThrow('Account is inactive.');

    expect(dataSourceMock.transaction).not.toHaveBeenCalled();
    expect(sessionsServiceMock.createSession).not.toHaveBeenCalled();
    expect(tokenServiceMock.signAccessToken).not.toHaveBeenCalled();
    expect(tokenServiceMock.signRefreshToken).not.toHaveBeenCalled();
  });

  it('should compare the password against a dummy hash when the user does not exist', async () => {
    const compareSpy = jest.spyOn(bcrypt, 'compare');

    usersServiceMock.findByEmailForAuth.mockResolvedValue(null);

    await expect(
      service.login(
        {
          email: 'unknown@example.com',
          password: 'Password123!',
        },
        {
          userAgent: 'Test Browser',
          ipAddress: '127.0.0.1',
        },
      ),
    ).rejects.toThrow('Invalid email or password.');

    expect(compareSpy).toHaveBeenCalledWith(
      'Password123!',
      expect.stringMatching(/^\$2[aby]\$12\$/),
    );

    expect(dataSourceMock.transaction).not.toHaveBeenCalled();

    compareSpy.mockRestore();
  });
});
