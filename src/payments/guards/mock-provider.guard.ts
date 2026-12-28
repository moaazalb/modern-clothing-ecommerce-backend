import { CanActivate, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { MOCK_PROVIDER_NAME } from '../constants/payment.constants';
import {
  areDemoPaymentsEnabled,
  hasSecureMockWebhookSecret,
} from '../config/demo-payment.config';

/**
 * Allows mock payment routes only when the mock provider is configured.
 *
 * In production, demo payments must be explicitly enabled and use a
 * secure custom webhook secret. Otherwise, routes behave as if they
 * do not exist.
 */
@Injectable()
export class MockProviderGuard implements CanActivate {
  /**
   * Injects the configuration service.
   *
   * @param configService Provides environment configuration.
   */
  constructor(private readonly configService: ConfigService) {}

  /**
   * Checks whether mock payment routes are allowed.
   *
   * @returns True when the request may continue.
   * @throws NotFoundException When demo payments are not allowed.
   */
  canActivate(): boolean {
    const provider = this.configService
      .get<string>('PAYMENT_PROVIDER')
      ?.trim()
      .toLowerCase();

    const isProduction =
      this.configService.get<string>('NODE_ENV') === 'production';

    if (
      provider !== MOCK_PROVIDER_NAME ||
      (isProduction &&
        (!areDemoPaymentsEnabled(this.configService) ||
          !hasSecureMockWebhookSecret(this.configService)))
    ) {
      throw new NotFoundException();
    }

    return true;
  }
}
