import test from 'node:test';
import assert from 'node:assert/strict';
import { AxiosInstance } from 'axios';
import { WajubConfig } from '../../types/wajub.types';
import { PROVIDER_UNREACHABLE, WAJUB_TIMEOUT, WajubService } from './wajub.service';

const config: WajubConfig = {
  baseUrl: 'https://api.wajub.com',
  secretKey: 'sk_test.secret',
  webhookSecret: 'whsec_test',
  paymentExpiryMinutes: 30,
  currency: 'RWF',
};

type Call = { method: string; url: string; data?: any; headers: Record<string, string> };

function stubClient(respond: (call: Call) => any): { client: AxiosInstance; calls: Call[] } {
  const calls: Call[] = [];
  const client = {
    request: async (options: any) => {
      const call: Call = {
        method: options.method,
        url: options.url,
        data: options.data,
        headers: options.headers,
      };
      calls.push(call);
      return respond(call);
    },
  } as unknown as AxiosInstance;
  return { client, calls };
}

const httpError = (status: number, data: any) =>
  Object.assign(new Error(`Request failed with status code ${status}`), { response: { status, data } });

const transaction = (status = 'pending') => ({
  id: 'trx_test_abc',
  amount: 500,
  currency: 'RWF',
  status,
});

test('createPayment sends the raw key, idempotency key and RW mobile money body', async () => {
  const { client, calls } = stubClient(() => ({ status: 201, data: { message: 'Payment initiated', transaction: transaction() } }));
  const service = new WajubService(config, { client });

  const result = await service.createPayment(
    {
      amount: 500,
      currency: 'RWF',
      phone: '+250780000000',
      name: 'Aline',
      reference: 'pay-1',
      description: 'Order',
      metadata: { paymentId: 'pay-1' },
      channels: ['rw.mtn'],
    },
    'pay:pay-1:create',
  );

  assert.equal(result.success, true);
  assert.equal(result.data?.id, 'trx_test_abc');
  assert.equal(calls[0].method, 'POST');
  assert.equal(calls[0].url, '/payments');
  assert.equal(calls[0].headers.Authorization, 'sk_test.secret');
  assert.equal(calls[0].headers['Idempotency-Key'], 'pay:pay-1:create');
  assert.deepEqual(calls[0].data, {
    amount: 500,
    currency: 'RWF',
    phone: '+250780000000',
    name: 'Aline',
    description: 'Order',
    reference: 'pay-1',
    metadata: { paymentId: 'pay-1' },
    expires: { in: 30 },
    accept: { channels: ['rw.mtn'] },
  });
});

test('chargePayment posts the channel and phone and keeps the 202 status', async () => {
  const { client, calls } = stubClient(() => ({
    status: 202,
    data: { message: 'Confirm the transaction on your phone.', transaction: transaction('processing') },
  }));
  const service = new WajubService(config, { client });

  const result = await service.chargePayment('trx_test_abc', { channel: 'rw.airtel', phone: '+250730000000' }, 'k');

  assert.equal(result.success, true);
  assert.equal(result.httpStatus, 202);
  assert.equal(result.message, 'Confirm the transaction on your phone.');
  assert.equal(result.data?.status, 'processing');
  assert.equal(calls[0].url, '/payments/trx_test_abc');
  assert.deepEqual(calls[0].data, { channel: 'rw.airtel', data: { phone: '+250730000000' } });
});

test('a 402 decline carries the provider code and payer message', async () => {
  const { client } = stubClient(() => {
    throw httpError(402, {
      message: 'Insufficient funds.',
      error_code: 'insufficient_funds',
      payer_message: 'This payment could not be completed.',
    });
  });
  const result = await new WajubService(config, { client }).chargePayment('trx_test_abc', { channel: 'rw.mtn', phone: '+250780000001' }, 'k');

  assert.equal(result.success, false);
  assert.equal(result.error?.code, 'WAJUB_HTTP_402');
  assert.equal(result.error?.httpStatus, 402);
  assert.equal(result.error?.providerCode, 'insufficient_funds');
  assert.equal(result.error?.message, 'Insufficient funds.');
  assert.equal(result.error?.payerMessage, 'This payment could not be completed.');
});

test('a 422 keeps the validation errors', async () => {
  const { client } = stubClient(() => {
    throw httpError(422, { message: 'This phone number belongs to MTN', errors: { phone: ['belongs to MTN'] } });
  });
  const result = await new WajubService(config, { client }).chargePayment('trx_test_abc', { channel: 'rw.airtel', phone: '+250780000000' }, 'k');

  assert.equal(result.error?.code, 'WAJUB_HTTP_422');
  assert.deepEqual(result.error?.details, { errors: { phone: ['belongs to MTN'] } });
});

test('a 409 is reported as such so callers can treat it as in progress', async () => {
  const { client } = stubClient(() => {
    throw httpError(409, { message: 'A charge is already in progress' });
  });
  const result = await new WajubService(config, { client }).chargePayment('trx_test_abc', { channel: 'rw.mtn', phone: '+250780000000' }, 'k');
  assert.equal(result.error?.httpStatus, 409);
});

test('a timeout is ambiguous, a DNS failure is unreachable', async () => {
  const timeout = stubClient(() => {
    throw Object.assign(new Error('timeout of 30000ms exceeded'), { code: 'ECONNABORTED' });
  });
  const unreachable = stubClient(() => {
    throw Object.assign(new Error('getaddrinfo ENOTFOUND api.wajub.com'), { code: 'ENOTFOUND' });
  });

  const a = await new WajubService(config, { client: timeout.client }).getPayment('trx_test_abc');
  const b = await new WajubService(config, { client: unreachable.client }).getPayment('trx_test_abc');

  assert.equal(a.error?.code, WAJUB_TIMEOUT);
  assert.equal(b.error?.code, PROVIDER_UNREACHABLE);
});

test('createRefund omits amount for a full refund and lists refunds from items', async () => {
  const { client, calls } = stubClient((call) =>
    call.method === 'POST'
      ? { status: 201, data: { refund: { id: 'rfd_test_1', transaction: 'trx_test_abc', amount: 500, currency: 'RWF', status: 'processing' } } }
      : { status: 200, data: { items: [{ id: 'rfd_test_1', status: 'succeeded' }] } },
  );
  const service = new WajubService(config, { client });

  const created = await service.createRefund(
    { payment: 'trx_test_abc', reason: 'requested_by_customer', reference: 'refund:p:1' },
    'refund:p:1',
  );
  const listed = await service.listRefunds('trx_test_abc');

  assert.equal(created.data?.id, 'rfd_test_1');
  assert.deepEqual(calls[0].data, { payment: 'trx_test_abc', reason: 'requested_by_customer', reference: 'refund:p:1' });
  assert.equal(calls[0].headers['Idempotency-Key'], 'refund:p:1');
  assert.equal(calls[1].url, '/payments/trx_test_abc/refunds');
  assert.equal(listed.data?.[0].status, 'succeeded');
});

test('refuses to call Wajub without a secret key', async () => {
  const { client, calls } = stubClient(() => ({ status: 200, data: {} }));
  const result = await new WajubService({ ...config, secretKey: '' }, { client }).getBalance();
  assert.equal(result.error?.code, 'CONFIGURATION_ERROR');
  assert.equal(calls.length, 0);
});

test('a 2xx without the expected object is a bad response, not a success', async () => {
  const { client } = stubClient(() => ({ status: 200, data: { message: 'ok' } }));
  const result = await new WajubService(config, { client }).getPayment('trx_test_abc');
  assert.equal(result.success, false);
  assert.equal(result.error?.code, 'WAJUB_BAD_RESPONSE');
});
