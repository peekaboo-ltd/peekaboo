import test from 'node:test';
import assert from 'node:assert/strict';
import { PaymentStatus } from '../types/payment-status.types';
import { WajubResult, WajubTransaction } from '../types/wajub.types';
import { reconcileWajubPayment, resolveNextStatus } from './paymentReconciliation';

type FakePayment = {
  id: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  externalReferenceId?: string | null;
  metadata?: Record<string, any> | null;
};

const NOW = new Date('2026-11-30T12:00:00Z');

function makeDeps(lookup: WajubResult<WajubTransaction>) {
  const statusUpdates: Array<{ status: PaymentStatus; metadata: Record<string, any> }> = [];
  const metadataUpdates: Record<string, any>[] = [];
  let lookups = 0;
  return {
    statusUpdates,
    metadataUpdates,
    get lookups() {
      return lookups;
    },
    deps: {
      getPayment: async () => {
        lookups += 1;
        return lookup;
      },
      updatePaymentStatus: async (id: string, status: PaymentStatus, metadata: Record<string, any>) => {
        statusUpdates.push({ status, metadata });
        return { ...basePayment(), id, status } as FakePayment;
      },
      updateMetadata: async (_id: string, metadata: Record<string, any>) => {
        metadataUpdates.push(metadata);
      },
      now: () => NOW,
    },
  };
}

const basePayment = (overrides: Partial<FakePayment> = {}): FakePayment => ({
  id: 'pay-1',
  amount: 500,
  currency: 'RWF',
  status: PaymentStatus.PENDING,
  externalReferenceId: 'trx_test_1',
  metadata: { existing: true },
  ...overrides,
});

const remote = (status: string, overrides: Partial<WajubTransaction> = {}): WajubResult<WajubTransaction> => ({
  success: true,
  data: { id: 'trx_test_1', amount: 500, currency: 'RWF', status: status as any, channel: 'rw.mtn', ...overrides },
});

test('pending payment becomes SUCCESSFUL when Wajub says succeeded', async () => {
  const fake = makeDeps(remote('succeeded', { receipt_url: 'https://invoice.wajub.com/r/x' }));
  const result = await reconcileWajubPayment(basePayment(), fake.deps, { source: 'webhook', eventId: 'evt_1' });

  assert.equal(result.outcome, 'updated');
  assert.equal(fake.statusUpdates[0].status, PaymentStatus.SUCCESSFUL);
  assert.equal(fake.statusUpdates[0].metadata.wajubLastStatus, 'succeeded');
  assert.equal(fake.statusUpdates[0].metadata.wajubLastEventId, 'evt_1');
  assert.equal(fake.statusUpdates[0].metadata.wajubReceiptUrl, 'https://invoice.wajub.com/r/x');
});

test('expired and cancelled payments become FAILED', async () => {
  for (const status of ['expired', 'cancelled', 'failed']) {
    const fake = makeDeps(remote(status));
    const result = await reconcileWajubPayment(basePayment(), fake.deps, { source: 'cron' });
    assert.equal(result.outcome, 'updated', status);
    assert.equal(fake.statusUpdates[0].status, PaymentStatus.FAILED, status);
  }
});

test('still processing writes metadata only', async () => {
  const fake = makeDeps(remote('processing'));
  const result = await reconcileWajubPayment(basePayment(), fake.deps, { source: 'cron' });

  assert.equal(result.outcome, 'unchanged');
  assert.equal(fake.statusUpdates.length, 0);
  assert.equal(fake.metadataUpdates[0].existing, true);
  assert.equal(fake.metadataUpdates[0].wajubLastStatus, 'processing');
  assert.equal(fake.metadataUpdates[0].wajubLastCheckedAt, NOW.toISOString());
});

test('a late success after a local failure is applied and flagged', async () => {
  const fake = makeDeps(remote('succeeded'));
  const result = await reconcileWajubPayment(
    basePayment({ status: PaymentStatus.FAILED }),
    fake.deps,
    { source: 'webhook' },
  );

  assert.equal(result.outcome, 'updated');
  assert.equal(fake.statusUpdates[0].status, PaymentStatus.SUCCESSFUL);
  assert.equal(fake.statusUpdates[0].metadata.wajubLateSuccessAfterFailure, NOW.toISOString());
});

test('a successful payment is never downgraded, refunds included', async () => {
  for (const status of ['failed', 'pending', 'refunded', 'partially_refunded']) {
    const fake = makeDeps(remote(status));
    const result = await reconcileWajubPayment(
      basePayment({ status: PaymentStatus.SUCCESSFUL }),
      fake.deps,
      { source: 'cron' },
    );
    assert.equal(result.outcome, 'unchanged', status);
    assert.equal(fake.statusUpdates.length, 0, status);
  }
});

test('a late pending never reopens a failed payment', () => {
  assert.equal(resolveNextStatus(PaymentStatus.FAILED, PaymentStatus.PENDING), PaymentStatus.FAILED);
});

test('amount mismatch is recorded and the status left alone', async () => {
  const fake = makeDeps(remote('succeeded', { amount: 100 }));
  const result = await reconcileWajubPayment(basePayment(), fake.deps, { source: 'webhook' });

  assert.equal(result.outcome, 'amount_mismatch');
  assert.equal(fake.statusUpdates.length, 0);
  assert.deepEqual(fake.metadataUpdates[0].wajubAmountMismatch.actual, { amount: 100, currency: 'RWF' });
});

test('currency mismatch counts as an amount mismatch', async () => {
  const fake = makeDeps(remote('succeeded', { currency: 'XAF' }));
  const result = await reconcileWajubPayment(basePayment(), fake.deps, { source: 'webhook' });
  assert.equal(result.outcome, 'amount_mismatch');
});

test('a failed lookup records the error and changes nothing', async () => {
  const fake = makeDeps({ success: false, error: { code: 'WAJUB_TIMEOUT', message: 'slow' } });
  const result = await reconcileWajubPayment(basePayment(), fake.deps, { source: 'cron' });

  assert.equal(result.outcome, 'lookup_failed');
  assert.equal(fake.statusUpdates.length, 0);
  assert.equal(fake.metadataUpdates[0].wajubLastLookupError.code, 'WAJUB_TIMEOUT');
});

test('a payment without a Wajub id is skipped without a lookup', async () => {
  const fake = makeDeps(remote('succeeded'));
  const result = await reconcileWajubPayment(basePayment({ externalReferenceId: null }), fake.deps, { source: 'cron' });
  assert.equal(result.outcome, 'missing_reference');
  assert.equal(fake.lookups, 0);
});

test('a transaction passed in (charge answered 200) is used without a lookup', async () => {
  const fake = makeDeps(remote('pending'));
  const result = await reconcileWajubPayment(basePayment(), fake.deps, {
    source: 'initiation',
    transaction: remote('succeeded').data,
  });
  assert.equal(result.outcome, 'updated');
  assert.equal(fake.lookups, 0);
});
