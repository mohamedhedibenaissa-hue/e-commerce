import http from 'node:http';
import { readFile, writeFile, unlink } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { openStore, FAMILIES, AUDIENCES } from './lib/db.js';
import * as v from './lib/views.js';

const MAX_UPLOAD = 25 * 1024 * 1024;
const MAX_FAILS = 8, FAIL_WINDOW = 15 * 60e3;
const PUBLIC = fileURLToPath(new URL('./public/', import.meta.url));
const TYPES = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const HEADERS = {
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'",
  'X-Content-Type-Options': 'nosniff',
  // same-origin (et non no-referrer) : sinon le navigateur envoie « Origin: null » sur les formulaires.
  'Referrer-Policy': 'same-origin',
};

class HttpError extends Error { constructor(status, text) { super(text); this.status = status; } }

// Le type est déduit du contenu : ni le nom ni le type annoncé ne sont fiables.
function imageExt(b) {
  if (b.length > 12) {
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return '.jpg';
    if (b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return '.png';
    if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return '.webp';
  }
  return null;
}

async function readForm(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    if ((size += c.length) > limit) throw new HttpError(413, 'Envoi trop volumineux.');
    chunks.push(c);
  }
  try {
    return await new Response(Buffer.concat(chunks), { headers: { 'content-type': req.headers['content-type'] || '' } }).formData();
  } catch { throw new HttpError(400, 'Formulaire illisible.'); }
}
const text = (form, key, max = 300) => { const x = form.get(key); return typeof x === 'string' ? x.trim().slice(0, max) : ''; };
const ids = (form, key) => form.getAll(key).map(Number).filter(Number.isSafeInteger);

export function createApp({ dataDir, trustProxy = false }) {
  const store = openStore(dataDir);
  const uploads = join(dataDir, 'uploads');
  const fails = new Map();

  async function handle(req, res) {
    const url = new URL(req.url, 'http://localhost');
    const path = url.pathname, query = k => (url.searchParams.get(k) || '').slice(0, 100);
    const send = (status, body, headers = {}) => {
      res.writeHead(status, { ...HEADERS, 'Content-Type': 'text/html; charset=utf-8', ...headers });
      res.end(req.method === 'HEAD' ? undefined : body);
    };
    const redirect = (to, headers) => send(303, '', { Location: to, ...headers });
    const s = store.settings();
    const page = (title, body, extra = {}, status = 200) =>
      send(status, v.layout({ s, collections: store.collections(), title, body, path, ...extra }));
    const notFound = () => page('Page introuvable', v.message('Page introuvable', 'Cette page n’existe pas ou n’est plus en ligne.'), {}, 404);
    const file = async (full, cache) => {
      const type = TYPES[extname(full)];
      if (!type) return notFound();
      let data;
      try { data = await readFile(full); } catch { return notFound(); }
      send(200, data, { 'Content-Type': type, 'Cache-Control': cache });
    };

    if (!['GET', 'HEAD', 'POST'].includes(req.method)) throw new HttpError(405, 'Méthode non autorisée.');
    const post = req.method === 'POST';

    if (!path.startsWith('/admin')) {
      if (post) throw new HttpError(405, 'Méthode non autorisée.');
      if (path === '/') {
        const latest = store.list({ perPage: 8 }).items;
        const collections = store.collections();
        const covers = collections.map(c => store.list({ collectionId: c.id, perPage: 1 }).items[0]);
        return page('', v.home({ s, collections, covers, latest }));
      }
      let m;
      if ((m = path.match(/^\/collections\/([a-z0-9-]+)$/))) {
        const c = store.collection(m[1]) || (m[1] === 'tous' && { name: 'Tous les produits', description: 'L’ensemble du catalogue.' });
        if (!c) return notFound();
        const params = { q: query('q').trim(), family: query('family'), audience: query('audience'), sort: query('sort') };
        const r = store.list({ ...params, collectionId: c.id, page: Number(query('page')) });
        return page(c.name, v.collectionPage({ c, path, params, r, families: store.families(c.id) }), { q: params.q });
      }
      if ((m = path.match(/^\/produits\/([a-z0-9-]+)$/))) {
        const p = store.product(m[1]);
        if (!p || !p.published) return notFound();
        const related = store.list({ family: p.family, perPage: 5 }).items.filter(x => x.id !== p.id).slice(0, 4);
        return page(p.name, v.productPage({ p, collections: store.productCollections(p.id), related }));
      }
      if ((m = path.match(/^\/uploads\/([a-f0-9-]+\.(?:jpg|png|webp))$/))) return file(join(uploads, m[1]), 'public, max-age=31536000, immutable');
      if ((m = path.match(/^\/([a-z0-9-]+\.[a-z0-9]+)$/))) return file(join(PUBLIC, m[1]), 'public, max-age=300');
      return notFound();
    }

    /* ---------- Admin ---------- */
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex');
    if (post) {
      let origin;
      try { origin = new URL(req.headers.origin).host; } catch { /* absent ou invalide */ }
      if (origin !== req.headers.host) throw new HttpError(403, 'Requête refusée.');
    }
    const token = (req.headers.cookie || '').match(/(?:^|;\s*)session=([a-f0-9]{64})(?:;|$)/)?.[1];
    const logged = store.validSession(token);
    const https = trustProxy && req.headers['x-forwarded-proto'] === 'https';
    const cookie = (value, age) => ({ 'Set-Cookie': `session=${value}; Path=/admin; HttpOnly; SameSite=Strict; Max-Age=${age}${https ? '; Secure' : ''}` });

    if (path === '/admin/login') {
      if (!post) return logged ? redirect('/admin') : send(200, v.login({ s }));
      const ip = (trustProxy && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress;
      const now = Date.now();
      for (const [k, f] of fails) if (f.until < now) fails.delete(k);
      const f = fails.get(ip) || { n: 0, until: now + FAIL_WINDOW };
      if (f.n >= MAX_FAILS) return send(429, v.login({ s, error: 'Trop d’essais. Réessaie dans 15 minutes.' }));
      const form = await readForm(req, 10_000);
      if (!store.checkPassword(text(form, 'password', 500))) {
        f.n++; fails.set(ip, f);
        return send(401, v.login({ s, error: 'Mot de passe incorrect.' }));
      }
      fails.delete(ip);
      return redirect('/admin', cookie(store.createSession(), 7 * 24 * 3600));
    }
    if (!logged) return redirect('/admin/login');

    const adminPage = (title, body, extra = {}, status = 200) =>
      send(status, v.admin({ s, title, body, ok: url.searchParams.has('ok'), ...extra }));

    if (path === '/admin/logout' && post) { store.endSession(token); return redirect('/', cookie('', 0)); }
    if (path === '/admin' && !post) {
      const q = query('q').trim();
      return adminPage('Produits', v.adminProducts({ q, r: store.list({ q, hidden: true, perPage: 30, page: Number(query('page')) }) }));
    }

    const m = path.match(/^\/admin\/produits\/(nouveau|\d+)(\/supprimer)?$/);
    if (m) {
      const existing = m[1] === 'nouveau' ? null : store.productById(Number(m[1]));
      if (m[1] !== 'nouveau' && !existing) return notFound();
      const drop = files => Promise.all(files.map(f => unlink(join(uploads, f)).catch(() => {})));
      if (m[2]) {
        if (!post || !existing) return notFound();
        store.deleteProduct(existing.id);
        await drop(existing.images.map(i => i.file));
        return redirect('/admin?ok');
      }
      if (!post) return adminPage(existing ? existing.name : 'Nouveau produit', v.adminProduct({
        p: existing || { published: 1 }, collections: store.collections(),
        chosen: existing ? store.productCollections(existing.id).map(c => c.id) : [] }));

      const form = await readForm(req, MAX_UPLOAD);
      const pick = (key, list) => list.includes(form.get(key)) ? form.get(key) : list[0];
      const p = { id: existing?.id, name: text(form, 'name', 150), brand: text(form, 'brand', 100), description: text(form, 'description', 5000),
        notes: text(form, 'notes'), family: pick('family', existing ? [existing.family, ...FAMILIES] : FAMILIES), audience: pick('audience', AUDIENCES), volume: text(form, 'volume', 60),
        price: text(form, 'price', 60), published: form.has('published'), collections: ids(form, 'collections') };
      const invalid = error => adminPage('Produit', v.adminProduct({ p: { ...p, images: existing?.images }, collections: store.collections(), chosen: p.collections }), { error }, 400);
      if (!p.name) return invalid('Le nom est obligatoire.');
      const images = [];
      for (const x of form.getAll('images')) {
        if (typeof x === 'string' || !x.size) continue;
        const data = Buffer.from(await x.arrayBuffer()), ext = imageExt(data);
        if (!ext) return invalid('Une des photos n’est pas au format JPG, PNG ou WebP. Rien n’a été enregistré.');
        images.push({ name: randomUUID() + ext, data });
      }
      await Promise.all(images.map(i => writeFile(join(uploads, i.name), i.data)));
      const removeImages = ids(form, 'remove');
      let id;
      try { id = store.saveProduct(p, { addImages: images.map(i => i.name), removeImages }); }
      catch (e) { await drop(images.map(i => i.name)); throw e; }
      await drop((existing?.images || []).filter(i => removeImages.includes(i.id)).map(i => i.file));
      return redirect(`/admin/produits/${id}?ok`);
    }

    if (path === '/admin/collections') {
      if (!post) return adminPage('Collections', v.adminCollections({ collections: store.collections() }));
      const form = await readForm(req, 50_000);
      const name = text(form, 'name', 100);
      if (!name) throw new HttpError(400, 'Le nom est obligatoire.');
      store.saveCollection({ id: Number(text(form, 'id')) || 0, name, description: text(form, 'description', 1000) });
      return redirect('/admin/collections?ok');
    }
    if (path === '/admin/collections/supprimer' && post) {
      store.deleteCollection(Number(text(await readForm(req, 10_000), 'id')) || 0);
      return redirect('/admin/collections?ok');
    }
    if (path === '/admin/reglages') {
      if (!post) return adminPage('Réglages', v.adminSettings({ s }));
      const form = await readForm(req, 50_000);
      const next = { name: text(form, 'name', 60), tagline: text(form, 'tagline', 160), contact: text(form, 'contact', 1000) };
      if (!next.name || !next.tagline) throw new HttpError(400, 'Le nom et la phrase d’accueil sont obligatoires.');
      for (const [k, x] of Object.entries(next)) store.set(k, x);
      return redirect('/admin/reglages?ok');
    }
    if (path === '/admin/mot-de-passe' && post) {
      const form = await readForm(req, 10_000), next = text(form, 'next', 500);
      const fail = error => adminPage('Réglages', v.adminSettings({ s }), { error }, 400);
      if (!store.checkPassword(text(form, 'current', 500))) return fail('Le mot de passe actuel est incorrect.');
      if (next.length < 12) return fail('Le nouveau mot de passe doit faire au moins 12 caractères.');
      store.setPassword(next);
      return redirect('/admin/reglages?ok', cookie(store.createSession(), 7 * 24 * 3600));
    }
    return notFound();
  }

  const server = http.createServer((req, res) => handle(req, res).catch(e => {
    if (!e.status) console.error(e);
    if (res.headersSent) return res.destroy();
    const s = store.settings();
    res.writeHead(e.status || 500, { ...HEADERS, 'Content-Type': 'text/html; charset=utf-8', Connection: 'close' });
    res.end(v.layout({ s, collections: store.collections(), title: 'Erreur', body: v.message('Une erreur est survenue', e.status ? e.message : 'Réessaie dans un instant.') }));
  }));
  server.on('close', () => store.close());
  return { server, store };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { server, store } = createApp({ dataDir: process.env.DATA_DIR || fileURLToPath(new URL('./data', import.meta.url)), trustProxy: process.env.TRUST_PROXY === '1' });
  if (process.env.RESET_PASSWORD === '1' || !store.hasPassword()) {
    const given = process.env.ADMIN_PASSWORD;
    if (given && given.length < 12) { console.error('ADMIN_PASSWORD doit faire au moins 12 caractères.'); process.exit(1); }
    const password = given || randomBytes(12).toString('base64url');
    store.setPassword(password);
    if (!given) console.log(`\nMot de passe admin (affiché une seule fois) : ${password}\n`);
  }
  const port = Number(process.env.PORT) || 3000;
  server.listen(port, () => console.log(`Site : http://localhost:${port}  |  Admin : http://localhost:${port}/admin`));
}
