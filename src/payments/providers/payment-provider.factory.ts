import { ConfigService } from '@nestjs/config';

import { MOCK_PROVIDER_NAME } from '../constants/payment.constants';
import {
  areDemoPaymentsEnabled,
  hasSecureMockWebhookSecret,
} from '../config/demo-payment.config';
import { MockPaymentProvider } from './mock-payment.provider';
import { PaymentProvider } from './payment.provider';

/**
 * Chooses the payment provider from PAYMENT_PROVIDER.
 *
 * The mock provider is allowed in production only when demo payments
 * are explicitly enabled and a secure webhook secret is configured.
 *
 * @param configService Provides environment configuration.
 * @returns The provider instance.
 * @throws Error If PAYMENT_PROVIDER is missing, unknown, or mock is unsafe.
 */
export function createPaymentProvider(
  configService: ConfigService,
): PaymentProvider {
  const name = configService
    .get<string>('PAYMENT_PROVIDER')
    ?.trim()
    .toLowerCase();

  if (!name) {
    throw new Error(
      'PAYMENT_PROVIDER is required (use "mock" for development).',
    );
  }

  switch (name) {
    case MOCK_PROVIDER_NAME: {
      const isProduction =
        configService.get<string>('NODE_ENV') === 'production';

      if (
        isProduction &&
        (!areDemoPaymentsEnabled(configService) ||
          !hasSecureMockWebhookSecret(configService))
      ) {
        throw new Error(
          'Mock payments in production require ALLOW_DEMO_PAYMENTS=true and a secure MOCK_PAYMENT_WEBHOOK_SECRET.',
        );
      }

      return new MockPaymentProvider(configService);
    }

    default:
      throw new Error(
        `Unknown PAYMENT_PROVIDER "${name}". Add its adapter in payment-provider.factory.ts.`,
      );
  }
}
