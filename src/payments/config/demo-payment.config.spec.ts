import { ConfigService } from '@nestjs/config';

import { DEFAULT_MOCK_WEBHOOK_SECRET } from '../constants/payment.constants';
import {
  areDemoPaymentsEnabled,
  hasSecureMockWebhookSecret,
} from './demo-payment.config';

describe('Demo payment config', () => {
  const createConfig = (values: Record<string, string>): ConfigService =>
    ({
      get: (key: string) => values[key],
    }) as unknown as ConfigService;

  describe('areDemoPaymentsEnabled', () => {
    it('returns true when explicitly enabled', () => {
      const config = createConfig({ ALLOW_DEMO_PAYMENTS: 'true' });

      expect(areDemoPaymentsEnabled(config)).toBe(true);
    });

    it('accepts whitespace and uppercase values', () => {
      const config = createConfig({ ALLOW_DEMO_PAYMENTS: ' TRUE ' });

      expect(areDemoPaymentsEnabled(config)).toBe(true);
    });

    it('returns false when missing or disabled', () => {
      expect(areDemoPaymentsEnabled(createConfig({}))).toBe(false);
      expect(
        areDemoPaymentsEnabled(createConfig({ ALLOW_DEMO_PAYMENTS: 'false' })),
      ).toBe(false);
    });
  });

  describe('hasSecureMockWebhookSecret', () => {
    it('accepts a custom secret of at least 32 bytes', () => {
      const config = createConfig({
        MOCK_PAYMENT_WEBHOOK_SECRET: 'a'.repeat(32),
      });

      expect(hasSecureMockWebhookSecret(config)).toBe(true);
    });

    it('rejects the default development secret', () => {
      const config = createConfig({
        MOCK_PAYMENT_WEBHOOK_SECRET: DEFAULT_MOCK_WEBHOOK_SECRET,
      });

      expect(hasSecureMockWebhookSecret(config)).toBe(false);
    });

    it('rejects missing, empty, or short secrets', () => {
      expect(hasSecureMockWebhookSecret(createConfig({}))).toBe(false);
      expect(
        hasSecureMockWebhookSecret(
          createConfig({ MOCK_PAYMENT_WEBHOOK_SECRET: '' }),
        ),
      ).toBe(false);
      expect(
        hasSecureMockWebhookSecret(
          createConfig({ MOCK_PAYMENT_WEBHOOK_SECRET: 'short-secret' }),
        ),
      ).toBe(false);
    });
  });
});
