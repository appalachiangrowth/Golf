import { createHmac } from 'crypto';
import { bookingIdIn } from './gateway.types';
import { PayPalGateway, toCents } from './paypal.gateway';
import { SquareGateway, squareSignatureValid } from './square.gateway';

const ID = '3f2b8c1e-5d4a-4b6f-9a7c-1e2d3c4b5a69';
const URL = 'https://salemgolfzone.com/api/webhooks/square';

/** Answers provider calls from a table of "METHOD path" → [status, body]. */
function mockApi(routes: Record<string, [number, unknown]>) {
  const calls: { key: string; host: string; body: string; headers: Record<string, string> }[] = [];
  global.fetch = jest.fn(async (url: string, init: RequestInit) => {
    const u = new globalThis.URL(url);
    const key = `${init.method ?? 'GET'} ${u.pathname}`;
    calls.push({ key, host: u.host, body: String(init.body ?? ''), headers: init.headers as Record<string, string> });
    const [status, body] = routes[key] ?? [404, {}];
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  return calls;
}

describe('Square', () => {
  const body = Buffer.from('{"type":"payment.updated","note":"café"}');
  const sign = (key: string, url: string, b: Buffer) => createHmac('sha256', key).update(url).update(b).digest('base64');
  const gateway = (mode: 'test' | 'live' = 'live') => new SquareGateway({ accessToken: 'EAAAx', locationId: 'LOC', signatureKey: 'key' }, mode);

  it('verifies signatures over URL + raw body', () => {
    const sig = sign('key', URL, body);
    expect(squareSignatureValid(body, sig, 'key', URL)).toBe(true);
    expect(squareSignatureValid(Buffer.from(body.toString().replace('café', 'cafe')), sig, 'key', URL)).toBe(false);
    expect(squareSignatureValid(body, sig, 'key', `${URL}/`)).toBe(false);
    expect(squareSignatureValid(body, sig, 'other', URL)).toBe(false);
    expect(squareSignatureValid(body, '', 'key', URL)).toBe(false);
  });

  it('is paid only when completed payments cover the order', async () => {
    const order = { id: 'O', state: 'OPEN', total_money: { amount: 3500 }, tenders: [{ id: 'P1' }, { id: 'P2' }] };
    const pay = (id: string, amount: number, status = 'COMPLETED') => ({ payment: { id, status, amount_money: { amount, currency: 'USD' } } });
    const base = { 'GET /v2/online-checkout/payment-links/L': [200, { payment_link: { order_id: 'O' } }], 'GET /v2/orders/O': [200, { order }] } as Record<string, [number, unknown]>;
    mockApi({ ...base, 'GET /v2/payments/P1': [200, pay('P1', 1000)], 'GET /v2/payments/P2': [200, pay('P2', 2500)] });
    expect(await gateway().check('L')).toEqual({ state: 'paid', amount: 3500, currency: 'usd', paymentId: 'P1' });
    mockApi({ ...base, 'GET /v2/payments/P1': [200, pay('P1', 1000)], 'GET /v2/payments/P2': [200, pay('P2', 2500, 'FAILED')] });
    expect((await gateway().check('L')).state).toBe('open');
  });

  it('uses the sandbox payment-note fallback in test mode only', async () => {
    const routes = { 'GET /v2/orders/X': [200, { order: { id: 'X' } }], 'GET /v2/payments/P': [200, { payment: { id: 'P', status: 'COMPLETED', note: `SGZ-1 · ${ID}`, amount_money: { amount: 3500, currency: 'USD' } } }] } as Record<string, [number, unknown]>;
    const event = { type: 'payment.updated', data: { object: { payment: { id: 'P', status: 'COMPLETED', order_id: 'X' } } } };
    const calls = mockApi(routes);
    expect((await gateway('test').bookingFor(event))?.bookingId).toBe(ID);
    expect(calls[0].host).toBe('connect.squareupsandbox.com');
    mockApi(routes);
    expect(await gateway('live').bookingFor(event)).toBeNull();
  });
});

describe('PayPal', () => {
  const headers = { authAlgo: 'SHA256withRSA', certUrl: 'https://api.paypal.com/v1/notifications/certs/C', transmissionId: 't', transmissionSig: 's', transmissionTime: '2026-12-17T00:00:00Z' };
  const token = { 'POST /v1/oauth2/token': [200, { access_token: 'T', expires_in: 3600 }] } as Record<string, [number, unknown]>;
  const gateway = () => new PayPalGateway({ clientId: `c${Math.random()}`, clientSecret: 's', webhookId: 'WH123' }, 'live', 'https://x/paypal');

  it('passes the raw event on unchanged and trusts only SUCCESS', async () => {
    const raw = '{ "resource":{"amount":{"value":35.00}},  "id":"WH-1" }';
    let calls = mockApi({ ...token, 'POST /v1/notifications/verify-webhook-signature': [200, { verification_status: 'SUCCESS' }] });
    expect(await gateway().verifyWebhook(Buffer.from(raw), headers)).toBe(true);
    expect(calls[1].body.endsWith(`"webhook_event":${raw}}`)).toBe(true);
    mockApi({ ...token, 'POST /v1/notifications/verify-webhook-signature': [200, { verification_status: 'FAILURE' }] });
    expect(await gateway().verifyWebhook(Buffer.from(raw), headers)).toBe(false);
    calls = mockApi(token);
    expect(await gateway().verifyWebhook(Buffer.from(raw), { ...headers, certUrl: 'https://paypal.com.evil.io/c' })).toBe(false);
    expect(await gateway().verifyWebhook(Buffer.from(raw), { ...headers, transmissionSig: undefined })).toBe(false);
    expect(await gateway().verifyWebhook(Buffer.from('not json'), headers)).toBe(false);
    expect(calls).toHaveLength(0);
  });

  it('captures with a stable request id and reads the captured amount', async () => {
    const done = { id: 'O', status: 'COMPLETED', purchase_units: [{ payments: { captures: [{ id: 'CAP', status: 'COMPLETED', amount: { value: '35.00', currency_code: 'USD' } }] } }] };
    const calls = mockApi({ ...token, 'POST /v2/checkout/orders/O/capture': [201, done] });
    expect(await gateway().capture('O', ID)).toEqual({ state: 'paid', amount: 3500, currency: 'usd', paymentId: 'CAP' });
    expect(calls[1].headers['PayPal-Request-Id']).toBe(`capture-${ID}`);
    mockApi({ ...token, 'POST /v2/checkout/orders/O/capture': [422, { details: [{ issue: 'ORDER_ALREADY_CAPTURED' }] }], 'GET /v2/checkout/orders/O': [200, done] });
    expect((await gateway().capture('O', ID)).state).toBe('paid');
    mockApi({ ...token, 'POST /v2/checkout/orders/O/capture': [422, { details: [{ issue: 'INSTRUMENT_DECLINED' }] }] });
    expect((await gateway().capture('O', ID)).state).toBe('closed');
  });

  it('parses amounts strictly', () => {
    expect([toCents('35.00'), toCents('35'), toCents('0.29'), toCents('35.001'), toCents('-5'), toCents(undefined)]).toEqual([3500, 3500, 29, -1, -1, -1]);
  });
});

it('finds our booking id inside provider fields', () => {
  expect(bookingIdIn(`SGZ-1 · ${ID.toUpperCase()}`)).toBe(ID);
  expect(bookingIdIn('order-42')).toBeNull();
  expect(bookingIdIn({ id: ID })).toBeNull();
});
