import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { MockProviderGuard } from './mock-provider.guard';

describe('MockProviderGuard', () => {
  const createGuard = (values: Record<string, string>): MockProviderGuard => {
    const config = {
      get: (key: string) => values[key],
    } as unknown as ConfigService;

    return new MockProviderGuard(config);
  };

  it('allows mock payments in development', () => {
    const guard = createGuard({
      PAYMENT_PROVIDER: 'mock',
      NODE_ENV: 'development',
    });

    expect(guard.canActivate()).toBe(true);
  });

  it('allows demo payments in production when explicitly enabled and secured', () => {
    const guard = createGuard({
      PAYMENT_PROVIDER: 'mock',
      NODE_ENV: 'production',
      ALLOW_DEMO_PAYMENTS: 'true',
      MOCK_PAYMENT_WEBHOOK_SECRET: 'a'.repeat(32),
    });

    expect(guard.canActivate()).toBe(true);
  });

  it('rejects mock routes in production when demo payments are disabled', () => {
    const guard = createGuard({
      PAYMENT_PROVIDER: 'mock',
      NODE_ENV: 'production',
      ALLOW_DEMO_PAYMENTS: 'false',
      MOCK_PAYMENT_WEBHOOK_SECRET: 'a'.repeat(32),
    });

    expect(() => guard.canActivate()).toThrow(NotFoundException);
  });

  it('rejects mock routes in production without a secure secret', () => {
    const guard = createGuard({
      PAYMENT_PROVIDER: 'mock',
      NODE_ENV: 'production',
      ALLOW_DEMO_PAYMENTS: 'true',
    });

    expect(() => guard.canActivate()).toThrow(NotFoundException);
  });

  it('rejects routes when another provider is configured', () => {
    const guard = createGuard({
      PAYMENT_PROVIDER: 'other',
      NODE_ENV: 'development',
    });

    expect(() => guard.canActivate()).toThrow(NotFoundException);
  });
});
