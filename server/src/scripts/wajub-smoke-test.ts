// Manual smoke test for the Wajub integration, sandbox keys only. Reads the
// balance, then creates and charges a payment and polls it to a final state.
// In sandbox the last 6 digits of the number pick the outcome:
// 000000 succeeds, 000001 insufficient funds, 000002 declined, 000003 timeout.
//
// Usage:
//   npm run wajub:smoke-test                       # +250780000000, 500 RWF
//   npm run wajub:smoke-test -- 0780000001 500     # insufficient funds
//   npm run wajub:smoke-test -- 0730000000 500     # Airtel
import 'dotenv/config';
import crypto from 'crypto';
import { WajubService } from '../integrations/wajub/wajub.service';
import { buildWajubConfig, isWajubSandboxKey } from '../integrations/wajub/wajub.config';
import { mapWajubPaymentStatus } from '../integrations/wajub/wajub.status';
import { formatPhoneMsisdn } from '../helpers/phone.helper';
import { PaymentStatus } from '../types/payment-status.types';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function main(): Promise<void> {
  const config = buildWajubConfig();
  if (!config.secretKey) throw new Error('Set WAJUB_SECRET_KEY first');
  if (!isWajubSandboxKey(config.secretKey)) {
    throw new Error('Refusing to run against a live key; use an sk_test.… key');
  }

  const service = new WajubService(config);
  const balance = await service.getBalance();
  console.log('balance:', JSON.stringify(balance.data ?? balance.error));

  const [phoneArg = '0780000000', amountArg = '500'] = process.argv.slice(2);
  const msisdn = formatPhoneMsisdn(phoneArg);
  if (!msisdn) throw new Error(`Invalid Rwandan phone number: ${phoneArg}`);
  const phone = `+${msisdn}`;
  // Rwandan Airtel numbers start 072/073; MTN 078/079.
  const channel = /^\+2507[23]/.test(phone) ? 'rw.airtel' : 'rw.mtn';

  const runId = crypto.randomUUID();
  const created = await service.createPayment(
    {
      amount: Number(amountArg),
      currency: 'RWF',
      phone,
      description: 'Peekaboo smoke test',
      reference: `smoke-${runId}`,
      channels: [channel],
    },
    `smoke:${runId}:create`,
  );
  if (!created.success || !created.data) {
    console.error('create failed:', created.error);
    process.exitCode = 1;
    return;
  }
  const id = created.data.id;
  console.log(`created ${id} (${created.data.status})`);

  const charge = await service.chargePayment(id, { channel, phone }, `smoke:${runId}:charge`);
  console.log(
    `charge via ${channel}:`,
    charge.success ? `${charge.httpStatus} ${charge.data?.status} – ${charge.message}` : charge.error,
  );
  if (!charge.success) return;

  for (let attempt = 1; attempt <= 12; attempt += 1) {
    await sleep(5000);
    const lookup = await service.getPayment(id);
    const status = lookup.data?.status;
    console.log(`poll ${attempt}: ${status ?? JSON.stringify(lookup.error)}`);
    if (status && mapWajubPaymentStatus(status) !== PaymentStatus.PENDING) return;
  }
  console.log('Still pending after 60s; the reconciliation cron would keep checking.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
