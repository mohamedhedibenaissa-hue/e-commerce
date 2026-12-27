import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { whatsapp } from '../src/articles.js';

const ADMIN = '00000000-0000-0000-0000-000000000001', OTHER = '00000000-0000-0000-0000-000000000002';
const dir = new URL('../supabase/migrations/', import.meta.url);
let db;

const as = async (role, uid, sql, args = []) => db.transaction(async tx => {
  await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(uid ? { sub: uid } : {})]);
  await tx.exec(`set local role ${role}`);
  return (await tx.query(sql, args)).rows;
});
const admin = (sql, args) => as('authenticated', ADMIN, sql, args);
const product = (extra = {}) => ({ slug: 'polo', category_id: 1, brand: '', name_fr: 'Polo', name_en: 'Polo shirt', description_fr: '', description_en: '',
  price_cents: 4000, delivery: 'express', lead_min_days: 10, lead_max_days: 20, images: [], published: true, variants: [{ size: 'M', stock: 2 }], ...extra });
const save = async p => (await admin('select save_product($1) as id', [p]))[0].id;
const variant = async id => (await db.query('select * from variants where product_id = $1', [id])).rows[0];
const order = (variant_id, extra = {}) => ({ client_key: randomUUID(), lang: 'fr', name: 'Test', email: 'client@example.com', phone: '0600000000',
  address: '1 rue du Test', zip: '75001', city: 'Paris', items: [{ variant_id, qty: 1 }], expected_total_cents: 4500, ...extra });
const place = async p => (await as('service_role', null, 'select place_order($1) as o', [p]))[0].o;

beforeEach(async () => {
  db = new PGlite();
  await db.exec(readFileSync(new URL('stub.sql', import.meta.url), 'utf8'));
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'));
  await db.exec(`insert into auth.users values ('${ADMIN}', 'a@example.com'), ('${OTHER}', 'b@example.com'); insert into admins values ('${ADMIN}');
    update settings set shipping_cents = 500, free_shipping_from_cents = 10000, payment_fr = 'x', contact_email = 'x', legal_name = 'x', address = 'x', siret = 'x', shop_open = true`);
});

test('la boutique ne peut pas ouvrir sans les informations obligatoires', async () => {
  await assert.rejects(admin("update settings set siret = ''"), /ready_to_open/);
  await admin("update settings set whatsapp = '33612345678'");
  await assert.rejects(admin("update settings set whatsapp = '06 12'"), /whatsapp/);
});

test('un visiteur ne voit que les produits publiés, et aucune commande', async () => {
  await save(product());
  const hidden = await save(product({ published: false }));
  assert.equal((await as('anon', null, 'select * from products')).length, 1);
  assert.equal((await as('anon', null, 'select * from variants where product_id = $1', [hidden])).length, 0);
  for (const t of ['orders', 'order_items', 'withdrawals', 'admins']) await assert.rejects(as('anon', null, `select * from ${t}`), /permission denied/);
});

test('les Edge Functions peuvent lire les réglages, pour les e-mails', async () => {
  assert.equal((await as('service_role', null, 'select contact_email from settings')).length, 1);
});

test('un compte non administrateur n’a aucun droit', async () => {
  const id = await save(product());
  const o = await place(order((await variant(id)).id));
  const other = (sql, args) => as('authenticated', OTHER, sql, args);
  assert.equal((await other('select * from orders')).length, 0);
  assert.equal((await other('update products set price_cents = 1 returning id')).length, 0);
  assert.equal((await other('update settings set shipping_cents = 0 returning id')).length, 0);
  await assert.rejects(other('insert into admins values ($1)', [OTHER]), /permission denied/);
  await assert.rejects(other('select set_order_status($1, $2)', [o.id, 'paid']), /forbidden/);
  await assert.rejects(other('select save_product($1)', [product()]), /forbidden/);
  await assert.rejects(other("insert into storage.objects (bucket_id, name) values ('products', 'x')"), /row-level security/);
  for (const role of ['anon', 'authenticated']) await assert.rejects(as(role, OTHER, 'select place_order($1)', [order(1)]), /permission denied/);
});

test('commande : total recalculé, stock réservé, envoi répété ignoré', async () => {
  const v = await variant(await save(product()));
  const p = order(v.id);
  const o = await place(p);
  assert.deepEqual([o.total_cents, o.items[0].name, o.created], [4500, 'Polo', true]);
  const again = await place(p);
  assert.deepEqual([again.number, again.created], [o.number, false]);
  assert.equal((await variant(v.product_id)).stock, 1);
  await assert.rejects(place(order(v.id, { expected_total_cents: 1 })), /price_changed/);
  await assert.rejects(place(order(v.id, { items: [{ variant_id: v.id, qty: 1 }, { variant_id: v.id, qty: 1 }] })), /out_of_stock/);
  await assert.rejects(place(order(v.id, { items: [{ variant_id: v.id, qty: 1 }, { variant_id: 999, qty: 1 }] })), /unavailable/);
  assert.equal((await variant(v.product_id)).stock, 1);
  assert.equal((await db.query('select * from orders')).rows.length, 1);
});

test('sur commande : pas de limite de stock, et port offert au-delà du seuil', async () => {
  const v = await variant(await save(product({ delivery: 'on_order', variants: [{ size: 'M', stock: 0 }] })));
  const o = await place(order(v.id, { items: [{ variant_id: v.id, qty: 3 }], expected_total_cents: 12000 }));
  assert.deepEqual([o.shipping_cents, o.items[0].lead_max_days], [0, 20]);
});

test('Europe : pays et point relais gardés, port jamais offert, pays hors zone refusé', async () => {
  const v = await variant(await save(product({ delivery: 'on_order' })));
  const items = [{ variant_id: v.id, qty: 3 }];
  const o = await place(order(v.id, { items, country: 'BE', zip: '1000', relay: 'Relais du centre', expected_total_cents: 12500 }));
  assert.deepEqual([o.shipping_cents, o.country, o.relay], [500, 'BE', 'Relais du centre']);
  await assert.rejects(place(order(v.id, { items, country: 'BE', expected_total_cents: 12000 })), /price_changed/);
  await assert.rejects(place(order(v.id, { country: 'CH' })), /country_check/);
});

test('une base neuve reprend les réglages du site sans base, boutique fermée', async () => {
  const fresh = new PGlite();
  await fresh.exec(readFileSync(new URL('stub.sql', import.meta.url), 'utf8'));
  for (const f of readdirSync(dir).sort()) await fresh.exec(readFileSync(new URL(f, dir), 'utf8'));
  const { rows: [s] } = await fresh.query('select shop_open, shipping_cents, free_shipping_from_cents, whatsapp, siret from settings');
  assert.deepEqual(s, { shop_open: false, shipping_cents: 1000, free_shipping_from_cents: 10000, whatsapp, siret: '' });
});

test('boutique fermée et limite par adresse e-mail', async () => {
  const v = await variant(await save(product({ variants: [{ size: 'M', stock: 9 }] })));
  for (let i = 0; i < 5; i++) await place(order(v.id));
  await assert.rejects(place(order(v.id)), /rate_limited/);
  await admin('update settings set shop_open = false');
  await assert.rejects(place(order(v.id, { email: 'z@example.com' })), /shop_closed/);
});

test('statuts : une étape à la fois, l’annulation rend le stock', async () => {
  const v = await variant(await save(product()));
  const o = await place(order(v.id));
  const to = s => admin('select set_order_status($1, $2)', [o.id, s]);
  await assert.rejects(to('shipped'), /invalid_transition/);
  await assert.rejects(to('nimporte'), /invalid_transition/);
  for (const s of ['paid', 'prepared', 'shipped', 'delivered', 'shipped', 'prepared']) await to(s);
  assert.equal((await variant(v.product_id)).stock, 1);
  await to('cancelled');
  assert.equal((await variant(v.product_id)).stock, 2);
  await assert.rejects(to('cancelled'), /invalid_transition/);
  await assert.rejects(to('new'), /invalid_transition/);
  assert.equal((await admin('select * from order_events')).length, 8);
});

test('modifier un produit n’efface pas une vente arrivée entre-temps', async () => {
  const id = await save(product({ variants: [{ size: 'M', stock: 5 }] }));
  const v = await variant(id);
  await place(order(v.id));
  await save(product({ id, variants: [{ id: v.id, size: 'M', stock: 8, stock_before: 5 }] }));
  assert.equal((await variant(id)).stock, 7);
  assert.notEqual(await save(product()), id); // même nom : adresse web différente
});

test('rétractation : numéro et e-mail doivent correspondre', async () => {
  const o = await place(order((await variant(await save(product()))).id));
  const ask = async p => (await as('service_role', null, 'select request_withdrawal($1) as w', [p]))[0].w;
  await assert.rejects(ask({ number: o.number, email: 'autre@example.com', name: 'T' }), /order_not_found/);
  assert.equal((await ask({ number: o.number.toLowerCase(), email: 'CLIENT@example.com', name: 'T' })).created, true);
  assert.equal((await ask({ number: o.number, email: o.email, name: 'T' })).created, false);
});
