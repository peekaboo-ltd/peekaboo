import { WajubConfig } from '../../types/wajub.types';

export const WAJUB_DEFAULT_BASE_URL = 'https://api.wajub.com';
export const WAJUB_WEBHOOK_ROUTE = '/api/v1/webhooks/wajub';

// Wajub refuses RWF payments below 500 (sandbox and live). Smaller charges
// are rejected, see PaymentService.resolveInitiationContext.
export const WAJUB_MIN_AMOUNT_RWF = 500;

const DEFAULT_EXPIRY_MINUTES = 30;

function readPositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt((value || '').trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function buildWajubConfig(): WajubConfig {
  return {
    baseUrl: (process.env.WAJUB_BASE_URL || WAJUB_DEFAULT_BASE_URL).trim().replace(/\/+$/, ''),
    secretKey: (process.env.WAJUB_SECRET_KEY || '').trim(),
    webhookSecret: (process.env.WAJUB_WEBHOOK_SECRET || '').trim(),
    webhookSecretPrevious: (process.env.WAJUB_WEBHOOK_SECRET_PREVIOUS || '').trim() || undefined,
    // Wajub accepts 5–43200 minutes.
    paymentExpiryMinutes: Math.min(
      43200,
      Math.max(5, readPositiveInt(process.env.WAJUB_PAYMENT_EXPIRY_MINUTES, DEFAULT_EXPIRY_MINUTES)),
    ),
    currency: 'RWF',
  };
}

export function isWajubSandboxKey(secretKey: string): boolean {
  return secretKey.startsWith('sk_test.');
}

// Fatal in production. A sandbox key is allowed everywhere (UAT runs with
// NODE_ENV=production against the sandbox); app.ts warns on every boot.
export function validateWajubStartupConfig(
  config: WajubConfig = buildWajubConfig(),
): string[] {
  const issues: string[] = [];

  if (!config.secretKey) {
    issues.push('Missing required Wajub env var: WAJUB_SECRET_KEY');
  } else if (!/^sk(_test)?\./.test(config.secretKey)) {
    issues.push('WAJUB_SECRET_KEY must be a secret key (sk_test.… or sk.…), not a public or restricted key');
  }

  if (!config.webhookSecret) {
    issues.push(
      'Missing required Wajub env var: WAJUB_WEBHOOK_SECRET (whsec_… signing secret of the webhook endpoint)',
    );
  }
  if (!config.baseUrl.startsWith('https://')) {
    issues.push('WAJUB_BASE_URL must be an https URL');
  }

  return issues;
}
