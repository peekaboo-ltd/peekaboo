import test from 'node:test';
import assert from 'node:assert/strict';
import { PaymentStatus } from '../../types/payment-status.types';
import { PaymentChannel } from '../../types/payment-provider.types';
import { mapWajubPaymentStatus, mapWajubRefundStatus, toWajubChannel } from './wajub.status';
import { validateWajubStartupConfig } from './wajub.config';

test('maps every Wajub payment status', () => {
  const cases: Array<[string, PaymentStatus]> = [
    ['pending', PaymentStatus.PENDING],
    ['processing', PaymentStatus.PENDING],
    ['partial', PaymentStatus.PENDING],
    ['succeeded', PaymentStatus.SUCCESSFUL],
    ['refunded', PaymentStatus.SUCCESSFUL],
    ['partially_refunded', PaymentStatus.SUCCESSFUL],
    ['failed', PaymentStatus.FAILED],
    ['cancelled', PaymentStatus.FAILED],
    ['expired', PaymentStatus.FAILED],
    ['something_new', PaymentStatus.PENDING],
    ['', PaymentStatus.PENDING],
  ];
  for (const [input, expected] of cases) {
    assert.equal(mapWajubPaymentStatus(input), expected, input);
  }
});

test('maps refund statuses and treats unknown ones as in progress', () => {
  assert.equal(mapWajubRefundStatus('succeeded'), 'succeeded');
  assert.equal(mapWajubRefundStatus('failed'), 'failed');
  assert.equal(mapWajubRefundStatus('pending'), 'pending');
  assert.equal(mapWajubRefundStatus('weird'), 'processing');
});

test('maps our channels to Wajub Rwanda channels', () => {
  assert.equal(toWajubChannel(PaymentChannel.MOMO), 'rw.mtn');
  assert.equal(toWajubChannel(PaymentChannel.AIRTEL_MONEY), 'rw.airtel');
});

test('startup validation allows sandbox keys (UAT) but rejects public keys and a missing secret', () => {
  const base = {
    baseUrl: 'https://api.wajub.com',
    secretKey: 'sk_test.abc',
    webhookSecret: 'whsec_x',
    paymentExpiryMinutes: 30,
    currency: 'RWF',
  };
  assert.deepEqual(validateWajubStartupConfig(base), []);
  assert.deepEqual(validateWajubStartupConfig({ ...base, secretKey: 'sk.live' }), []);
  assert.equal(validateWajubStartupConfig({ ...base, secretKey: 'pk_test.abc' }).length, 1);
  assert.equal(validateWajubStartupConfig({ ...base, webhookSecret: '' }).length, 1);
});
