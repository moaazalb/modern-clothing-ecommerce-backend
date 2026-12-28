import { ConfigService } from '@nestjs/config';

import { createPaymentProvider } from './payment-provider.factory';
import { MockPaymentProvider } from './mock-payment.provider';

describe('createPaymentProvider', () => {
  const createConfig = (values: Record<string, string>): ConfigService =>
    ({
      get: (key: string) => values[key],
    }) as unknown as ConfigService;

  it('creates the mock provider in development', () => {
    const config = createConfig({
      PAYMENT_PROVIDER: 'mock',
      NODE_ENV: 'development',
    });

    expect(createPaymentProvider(config)).toBeInstanceOf(MockPaymentProvider);
  });

  it('rejects mock payments in production when demo payments are disabled', () => {
    const config = createConfig({
      PAYMENT_PROVIDER: 'mock',
      NODE_ENV: 'production',
      ALLOW_DEMO_PAYMENTS: 'false',
      MOCK_PAYMENT_WEBHOOK_SECRET: 'a'.repeat(32),
    });

    expect(() => createPaymentProvider(config)).toThrow(
      'Mock payments in production require ALLOW_DEMO_PAYMENTS=true',
    );
  });

  it('rejects mock payments in production without a secure secret', () => {
    const config = createConfig({
      PAYMENT_PROVIDER: 'mock',
      NODE_ENV: 'production',
      ALLOW_DEMO_PAYMENTS: 'true',
    });

    expect(() => createPaymentProvider(config)).toThrow(
      'Mock payments in production require ALLOW_DEMO_PAYMENTS=true',
    );
  });

  it('creates the mock provider in production when explicitly enabled and secured', () => {
    const config = createConfig({
      PAYMENT_PROVIDER: 'mock',
      NODE_ENV: 'production',
      ALLOW_DEMO_PAYMENTS: 'true',
      MOCK_PAYMENT_WEBHOOK_SECRET: 'a'.repeat(32),
    });

    expect(createPaymentProvider(config)).toBeInstanceOf(MockPaymentProvider);
  });

  it('rejects a missing payment provider', () => {
    const config = createConfig({
      NODE_ENV: 'development',
    });

    expect(() => createPaymentProvider(config)).toThrow(
      'PAYMENT_PROVIDER is required',
    );
  });

  it('rejects an unknown payment provider', () => {
    const config = createConfig({
      PAYMENT_PROVIDER: 'unknown',
      NODE_ENV: 'development',
    });

    expect(() => createPaymentProvider(config)).toThrow(
      'Unknown PAYMENT_PROVIDER',
    );
  });
});
