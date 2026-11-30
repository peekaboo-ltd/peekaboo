import test from 'node:test';
import assert from 'node:assert/strict';
import { PaymentProvider } from '../types/payment-provider.types';
import { PaymentStatus } from '../types/payment-status.types';
import { WajubRefund } from '../types/wajub.types';
import { assertRefundable, mergeProviderRefunds, PaymentRefundRecord } from './paymentRefund';

const NOW = '2026-11-30T12:00:00.000Z';

const payment = (refunds: PaymentRefundRecord[] = [], overrides: Record<string, any> = {}) => ({
  provider: PaymentProvider.WAJUB,
  status: PaymentStatus.SUCCESSFUL,
  amount: '5000.00',
  externalReferenceId: 'trx_test_1',
  metadata: { refunds },
  ...overrides,
});

const record = (overrides: Partial<PaymentRefundRecord> = {}): PaymentRefundRecord => ({
  key: 'refund:p:1',
  amount: 1000,
  reason: 'requested_by_customer',
  state: 'succeeded',
  requestedAt: NOW,
  ...overrides,
});

test('defaults to refunding everything that is left', () => {
  assert.equal(assertRefundable(payment()), 5000);
  assert.equal(assertRefundable(payment([record({ amount: 1500 })])), 3500);
});

test('allows partial refunds up to the remainder', () => {
  assert.equal(assertRefundable(payment([record()]), 4000), 4000);
  assert.throws(() => assertRefundable(payment([record()]), 4001), /cannot exceed the refundable amount \(4000 RWF\)/);
});

test('failed and cancelled refunds do not count against the remainder', () => {
  const refunds = [record({ state: 'failed' }), record({ key: 'refund:p:2', state: 'cancelled' })];
  assert.equal(assertRefundable(payment(refunds)), 5000);
});

test('in-flight refunds count against the remainder', () => {
  const refunds = [record({ state: 'processing', amount: 5000 })];
  assert.throws(() => assertRefundable(payment(refunds)), /already been fully refunded/);
});

test('blocks a new refund while one is unconfirmed', () => {
  assert.throws(() => assertRefundable(payment([record({ state: 'requested' })]), 100), /not been confirmed/);
});

test('rejects non-Wajub, unpaid and fractional refunds', () => {
  assert.throws(() => assertRefundable(payment([], { provider: PaymentProvider.MVEND })), /Only Wajub/);
  assert.throws(() => assertRefundable(payment([], { status: PaymentStatus.PENDING })), /Only successful/);
  assert.throws(() => assertRefundable(payment([], { externalReferenceId: null })), /no Wajub transaction/);
  assert.throws(() => assertRefundable(payment(), 10.5), /whole number/);
  assert.throws(() => assertRefundable(payment(), 0), /positive/);
});

const remoteRefund = (overrides: Partial<WajubRefund> = {}): WajubRefund => ({
  id: 'rfd_test_1',
  transaction: 'trx_test_1',
  reference: 'refund:p:1',
  amount: 1000,
  currency: 'RWF',
  status: 'succeeded',
  reason: 'requested_by_customer',
  fee_amount: 20,
  ...overrides,
});

test('a request whose answer was lost is matched by reference', () => {
  const { records, changed } = mergeProviderRefunds([record({ state: 'requested' })], [remoteRefund()], NOW);
  assert.equal(changed, true);
  assert.equal(records[0].wajubRefundId, 'rfd_test_1');
  assert.equal(records[0].state, 'succeeded');
  assert.equal(records[0].feeAmount, 20);
});

test('a final state is not overwritten by an older in-flight one', () => {
  const existing = [record({ wajubRefundId: 'rfd_test_1', state: 'succeeded' })];
  const { records, changed } = mergeProviderRefunds(existing, [remoteRefund({ status: 'processing' })], NOW);
  assert.equal(changed, false);
  assert.equal(records[0].state, 'succeeded');
});

test('a failure reason is kept', () => {
  const existing = [record({ wajubRefundId: 'rfd_test_1', state: 'processing' })];
  const { records } = mergeProviderRefunds(
    existing,
    [remoteRefund({ status: 'failed', failure_reason: { code: 'x', message: 'Operator refused' } })],
    NOW,
  );
  assert.equal(records[0].state, 'failed');
  assert.equal(records[0].failureReason, 'Operator refused');
});

test('refunds made outside Peekaboo are appended', () => {
  const { records, changed } = mergeProviderRefunds(
    [],
    [remoteRefund({ id: 'rfd_test_konsole', reference: null, reason: 'something_else' })],
    NOW,
  );
  assert.equal(changed, true);
  assert.equal(records.length, 1);
  assert.equal(records[0].key, 'rfd_test_konsole');
  assert.equal(records[0].reason, 'reconciliation');
});

test('nothing changes when Wajub agrees with us', () => {
  const existing = [record({ wajubRefundId: 'rfd_test_1', state: 'succeeded' })];
  assert.equal(mergeProviderRefunds(existing, [remoteRefund()], NOW).changed, false);
});
