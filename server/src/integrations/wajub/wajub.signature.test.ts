import test from 'node:test';
import assert from 'node:assert/strict';
import { signWajubPayload, verifyWajubSignature } from './wajub.signature';

const SECRET = 'whsec_test_current';
const PREVIOUS = 'whsec_test_previous';
const NOW = 1_764_500_000;
const BODY = JSON.stringify({ id: 'evt_1', event: 'payment.succeeded', data: { id: 'trx_test_1' } });

const verify = (overrides: Partial<Parameters<typeof verifyWajubSignature>[0]> = {}) =>
  verifyWajubSignature({
    rawBody: Buffer.from(BODY),
    signatureHeaders: [signWajubPayload(BODY, NOW, SECRET)],
    timestampHeader: String(NOW),
    secrets: [SECRET],
    nowSeconds: NOW,
    ...overrides,
  });

test('accepts a valid signature over the raw body', () => {
  assert.deepEqual(verify(), { valid: true });
});

test('rejects a tampered body', () => {
  const result = verify({ rawBody: Buffer.from(BODY.replace('succeeded', 'failed')) });
  assert.deepEqual(result, { valid: false, reason: 'mismatch' });
});

test('rejects a signature made with another secret', () => {
  const result = verify({ signatureHeaders: [signWajubPayload(BODY, NOW, 'whsec_other')] });
  assert.deepEqual(result, { valid: false, reason: 'mismatch' });
});

test('rejects a signature bound to a different timestamp', () => {
  const result = verify({ timestampHeader: String(NOW + 1) });
  assert.deepEqual(result, { valid: false, reason: 'mismatch' });
});

test('rejects a header without the v1= prefix', () => {
  const bare = signWajubPayload(BODY, NOW, SECRET).replace('v1=', '');
  assert.deepEqual(verify({ signatureHeaders: [bare] }), { valid: false, reason: 'bad_format' });
});

test('rejects a truncated signature without throwing', () => {
  const short = signWajubPayload(BODY, NOW, SECRET).slice(0, 20);
  assert.deepEqual(verify({ signatureHeaders: [short] }), { valid: false, reason: 'mismatch' });
});

test('rejects a stale timestamp even when the signature matches', () => {
  const old = NOW - 301;
  const result = verify({
    signatureHeaders: [signWajubPayload(BODY, old, SECRET)],
    timestampHeader: String(old),
  });
  assert.deepEqual(result, { valid: false, reason: 'stale_timestamp' });
});

test('accepts a timestamp at the edge of the tolerance', () => {
  const edge = NOW - 300;
  const result = verify({
    signatureHeaders: [signWajubPayload(BODY, edge, SECRET)],
    timestampHeader: String(edge),
  });
  assert.deepEqual(result, { valid: true });
});

test('accepts the previous secret during a rotation', () => {
  const result = verify({
    signatureHeaders: [signWajubPayload(BODY, NOW, 'whsec_new'), signWajubPayload(BODY, NOW, PREVIOUS)],
    secrets: [SECRET, PREVIOUS],
  });
  assert.deepEqual(result, { valid: true });
});

test('fails closed when headers or secrets are missing', () => {
  assert.deepEqual(verify({ signatureHeaders: [undefined] }), { valid: false, reason: 'missing_headers' });
  assert.deepEqual(verify({ timestampHeader: undefined }), { valid: false, reason: 'missing_headers' });
  assert.deepEqual(verify({ rawBody: undefined }), { valid: false, reason: 'missing_headers' });
  assert.deepEqual(verify({ secrets: ['', undefined] }), { valid: false, reason: 'no_secret' });
});
