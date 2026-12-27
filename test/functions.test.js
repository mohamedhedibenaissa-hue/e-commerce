import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createOrder } from '../supabase/functions/create-order/handler.ts';
import { requestWithdrawal } from '../supabase/functions/request-withdrawal/handler.ts';

const realFetch = globalThis.fetch;
const vars = { SUPABASE_URL: 'http://db', SUPABASE_SERVICE_ROLE_KEY: 'ey.x', RESEND_API_KEY: 'r', EMAIL_FROM: 'Twotwo <a@example.com>', SITE_URL: 'https://site.example/' };
const saved = { number: 'TT-1', created: true, lang: 'fr', email: 'c@example.com', name: '<img src=x>', phone: '06', address: 'rue', zip: '75001', city: 'Paris', country: 'FR', relay: '', note: '',
  shipping_cents: 500, total_cents: 4500, items: [{ name: 'Polo', size: 'M', qty: 1, price_cents: 4000, delivery: 'express' }] };
let calls, replies;
beforeEach(() => {
  calls = [];
  replies = { place_order: [200, saved], settings: [200, [{ payment_fr: 'Virement', contact_email: 'shop@example.com' }]], 'api.resend.com': [200, {}] };
  globalThis.fetch = async (url, o) => {
    calls.push({ url: String(url), body: o?.body });
    const [, [status, body]] = Object.entries(replies).find(([k]) => String(url).includes(k));
    return new Response(JSON.stringify(body), { status });
  };
});
afterEach(() => { globalThis.fetch = realFetch; });

const valid = { client_key: '00000000-0000-4000-8000-000000000000', lang: 'fr', name: 'Client', email: 'c@example.com', phone: '06 00 00 00 00', address: '1 rue', zip: '75001', city: 'Paris', country: 'FR',
  expected_total_cents: 4500, items: [{ variant_id: 1, qty: 1 }] };
const send = async (body, env = vars) => {
  const r = await createOrder(new Request('http://f', { method: 'POST', body: JSON.stringify(body) }), k => env[k]);
  return [r.status, await r.json()];
};
const mails = () => calls.filter(c => c.url.includes('resend')).map(c => JSON.parse(c.body));

test('une commande valide envoie un e-mail au client et un à la boutique', async () => {
  assert.deepEqual(await send(valid), [200, { number: 'TT-1', total_cents: 4500 }]);
  assert.deepEqual(mails().map(m => m.to).sort(), ['c@example.com', 'shop@example.com']);
  assert.ok(mails().every(m => !m.html.includes('<img')));
  assert.ok(mails().some(m => m.html.includes('https://site.example/retractation')));
});

test('hors de France, l’e-mail indique le pays et le point relais, sans promettre le délai français', async () => {
  replies.place_order = [200, { ...saved, country: 'BE', zip: '1000', city: 'Bruxelles', relay: 'Relais du centre' }];
  assert.equal((await send({ ...valid, country: 'BE', zip: '1000' }))[0], 200);
  assert.ok(mails().every(m => m.html.includes('1000 Bruxelles, Belgique') && m.html.includes('Relais du centre') && !m.html.includes('jours ouvrés')));
});

test('les saisies invalides sont refusées avant la base', async () => {
  for (const bad of [{ email: 'x' }, { zip: '97400' }, { zip: 'ABCDE' }, { country: 'CH' }, { country: '' }, { country: 'BE', zip: '!' }, { phone: 'abc' }, { items: [] }, { items: [{ variant_id: 1, qty: 99 }] }, { name: ' ' }, { client_key: 'x' }, { website: 'spam' }])
    assert.equal((await send({ ...valid, ...bad }))[0], 400, JSON.stringify(bad));
  assert.equal(calls.length, 0);
});

test('un e-mail en échec ne bloque pas la commande, un doublon n’en renvoie pas', async () => {
  replies['api.resend.com'] = [500, {}];
  assert.equal((await send(valid))[0], 200);
  calls = []; replies.place_order = [200, { ...saved, created: false }];
  assert.equal((await send(valid))[0], 200);
  assert.equal(mails().length, 0);
});

test('les erreurs connues sont transmises, les autres restent internes', async () => {
  replies.place_order = [400, { message: 'out_of_stock', details: 'Polo (M)' }];
  assert.deepEqual(await send(valid), [400, { error: 'out_of_stock', detail: 'Polo (M)' }]);
  replies.place_order = [400, { message: 'secret interne', code: 'XX000' }];
  assert.deepEqual(await send(valid), [500, { error: 'server' }]);
});

test('l’anti-robot est exigé quand il est configuré', async () => {
  assert.deepEqual(await send(valid, { ...vars, TURNSTILE_SECRET_KEY: 's' }), [400, { error: 'captcha', detail: undefined }].map(x => typeof x === 'object' ? { error: 'captcha' } : x));
});

test('la rétractation envoie un accusé de réception', async () => {
  replies.request_withdrawal = [200, { created: true, number: 'TT-1', email: 'c@example.com', lang: 'fr', name: 'C', message: '', at: '2026-12-27T10:00:00Z' }];
  const r = await requestWithdrawal(new Request('http://f', { method: 'POST', body: JSON.stringify({ name: 'C', email: 'c@example.com', number: 'TT-1' }) }), k => vars[k]);
  assert.equal((await r.json()).mailed, true);
  assert.equal(mails().length, 2);
});
