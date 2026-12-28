import { ConfigService } from '@nestjs/config';

import { DEFAULT_MOCK_WEBHOOK_SECRET } from '../constants/payment.constants';

/**
 * Checks whether demo payments are explicitly enabled in production.
 *
 * @param configService Provides environment configuration.
 * @returns True only when demo payments are explicitly enabled.
 */
export function areDemoPaymentsEnabled(configService: ConfigService): boolean {
  return (
    configService.get<string>('ALLOW_DEMO_PAYMENTS')?.trim().toLowerCase() ===
    'true'
  );
}

/**
 * Checks whether the mock webhook secret is safe for production.
 *
 * @param configService Provides environment configuration.
 * @returns True when a custom secret of sufficient length is configured.
 */
export function hasSecureMockWebhookSecret(
  configService: ConfigService,
): boolean {
  const secret = configService
    .get<string>('MOCK_PAYMENT_WEBHOOK_SECRET')
    ?.trim();

  return (
    !!secret &&
    secret !== DEFAULT_MOCK_WEBHOOK_SECRET &&
    Buffer.byteLength(secret, 'utf8') >= 32
  );
}
