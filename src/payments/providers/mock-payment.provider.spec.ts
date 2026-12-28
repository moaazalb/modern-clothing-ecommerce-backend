import { ConfigService } from '@nestjs/config';

import { DEFAULT_MOCK_WEBHOOK_SECRET } from '../constants/payment.constants';
import { MockPaymentProvider } from './mock-payment.provider';

describe('MockPaymentProvider', () => {
  const createConfig = (values: Record<string, string>): ConfigService =>
    ({
      get: (key: string) => values[key],
    }) as unknown as ConfigService;

  it('allows the default secret in development', () => {
    const config = createConfig({
      NODE_ENV: 'development',
    });

    expect(() => new MockPaymentProvider(config)).not.toThrow();
  });

  it('rejects the default secret in production', () => {
    const config = createConfig({
      NODE_ENV: 'production',
      MOCK_PAYMENT_WEBHOOK_SECRET: DEFAULT_MOCK_WEBHOOK_SECRET,
    });

    expect(() => new MockPaymentProvider(config)).toThrow(
      'Mock payment provider requires a secure MOCK_PAYMENT_WEBHOOK_SECRET in production.',
    );
  });

  it('rejects a missing secret in production', () => {
    const config = createConfig({
      NODE_ENV: 'production',
    });

    expect(() => new MockPaymentProvider(config)).toThrow();
  });

  it('rejects a short secret in production', () => {
    const config = createConfig({
      NODE_ENV: 'production',
      MOCK_PAYMENT_WEBHOOK_SECRET: 'short-secret',
    });

    expect(() => new MockPaymentProvider(config)).toThrow();
  });

  it('allows a secure custom secret in production', () => {
    const config = createConfig({
      NODE_ENV: 'production',
      MOCK_PAYMENT_WEBHOOK_SECRET: 'a'.repeat(32),
    });

    expect(() => new MockPaymentProvider(config)).not.toThrow();
  });
});
