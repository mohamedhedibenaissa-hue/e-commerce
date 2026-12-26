import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../server.js';

const PASSWORD = 'mot-de-passe-de-test';
let app, base, dir, cookie;
const go = (path, o = {}) => fetch(base + path, { redirect: 'manual', ...o, headers: { ...(cookie && { cookie }), ...o.headers } });
const post = (path, body, headers = {}) => go(path, { method: 'POST', body, headers: { origin: base, ...headers } });
const productForm = (extra = {}) => {
  const f = new FormData();
  for (const [k, x] of Object.entries({ name: 'Été <b>Test</b>', family: 'Sacs', audience: 'Femme', published: '1', ...extra })) f.append(k, x);
  return f;
};

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'catalogue-'));
  app = createApp({ dataDir: dir });
  app.store.setPassword(PASSWORD);
  await new Promise(r => app.server.listen(0, r));
  base = `http://localhost:${app.server.address().port}`;
});
after(async () => { app.server.closeAllConnections(); await new Promise(r => app.server.close(r)); rmSync(dir, { recursive: true }); });

test('le catalogue est public et paginé', async () => {
  const one = await (await go('/collections/tous')).text();
  const last = await (await go('/collections/tous?page=2')).text();
  assert.equal(one.match(/class="card"/g).length, 12);
  assert.equal(last.match(/class="card"/g).length, 12);
  assert.equal((await go('/collections/inconnue')).status, 404);
  const search = await (await go('/collections/tous?q=detour')).text();
  assert.equal(search.match(/class="card"/g).length, 2);
});

test('l’accueil présente les trois catégories', async () => {
  const home = await (await go('/')).text();
  const cats = home.slice(home.indexOf('class="cats"'), home.indexOf('Derniers ajouts'));
  assert.deepEqual([...cats.matchAll(/<h2>(.*?)<\/h2>/g)].map(m => m[1]), ['Vêtements', 'Sneakers', 'Accessoires']);
  for (const slug of ['vetements', 'sneakers', 'accessoires']) {
    const html = await (await go(`/collections/${slug}`)).text();
    assert.equal(html.match(/class="card"/g).length, 8);
  }
});

test('l’admin exige une connexion', async () => {
  for (const p of ['/admin', '/admin/produits/1', '/admin/reglages']) assert.equal((await go(p)).headers.get('location'), '/admin/login');
  assert.equal((await post('/admin/produits/1/supprimer')).headers.get('location'), '/admin/login');
  assert.ok(app.store.productById(1));
  assert.equal((await post('/admin/login', new URLSearchParams({ password: 'faux' }))).status, 401);
  const ok = await post('/admin/login', new URLSearchParams({ password: PASSWORD }));
  assert.equal(ok.status, 303);
  assert.match(ok.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
  cookie = ok.headers.get('set-cookie').split(';')[0];
  assert.equal((await go('/admin')).status, 200);
});

test('une requête d’un autre site est refusée', async () => {
  assert.equal((await post('/admin/produits/1/supprimer', undefined, { origin: 'http://autre.example' })).status, 403);
  assert.ok(app.store.productById(1));
});

test('ajouter, masquer puis supprimer un produit avec photo', async () => {
  const png = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(20)]);
  const created = await post('/admin/produits/nouveau', productForm({ images: new File([png], '../x.png') }));
  assert.equal(created.status, 303);
  const id = created.headers.get('location').match(/\d+/)[0];
  const { slug, images } = app.store.productById(Number(id));
  const shown = await (await go(`/produits/${slug}`)).text();
  assert.ok(!shown.includes('<b>Test'));
  assert.equal((await go(`/uploads/${images[0].file}`)).headers.get('content-type'), 'image/png');
  const hide = productForm(); hide.delete('published');
  await post(`/admin/produits/${id}`, hide);
  assert.equal((await go(`/produits/${slug}`)).status, 404);
  await post(`/admin/produits/${id}/supprimer`);
  assert.equal(readdirSync(join(dir, 'uploads')).length, 0);
});

test('un fichier qui n’est pas une image est refusé', async () => {
  const r = await post('/admin/produits/nouveau', productForm({ images: new File(['<svg onload=alert(1)>'], 'a.png', { type: 'image/png' }) }));
  assert.equal(r.status, 400);
});

test('les essais de mot de passe sont limités', async () => {
  let last;
  for (let i = 0; i < 9; i++) last = await post('/admin/login', new URLSearchParams({ password: 'faux' }));
  assert.equal(last.status, 429);
});
