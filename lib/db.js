import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { collections, products, TAGLINE } from './seed.js';

// Colonnes : family = type d'article, notes = matières et détails, volume = tailles.
export const FAMILIES = ['T-shirts', 'Sweats', 'Vestes', 'Pantalons', 'Sneakers basses', 'Sneakers montantes', 'Sacs', 'Casquettes', 'Ceintures', 'Autre'];
export const AUDIENCES = ['Mixte', 'Femme', 'Homme'];
export const PER_PAGE = 12;
const SESSION_MS = 7 * 24 * 3600e3;

export const fold = s => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export const slugify = s => fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'article';
const sha = s => createHash('sha256').update(s).digest('hex');

const SORTS = {
  recent: 'p.id DESC',
  az: 'p.search ASC, p.id',
  za: 'p.search DESC, p.id',
};

export function openStore(dir) {
  mkdirSync(join(dir, 'uploads'), { recursive: true });
  const db = new DatabaseSync(join(dir, 'catalogue.db'));
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS collections (
      id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL, brand TEXT NOT NULL, description TEXT NOT NULL,
      notes TEXT NOT NULL, family TEXT NOT NULL, audience TEXT NOT NULL,
      volume TEXT NOT NULL, price TEXT NOT NULL, published INTEGER NOT NULL,
      search TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS product_collections (
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      collection_id INTEGER NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
      PRIMARY KEY (product_id, collection_id));
    CREATE TABLE IF NOT EXISTS images (
      id INTEGER PRIMARY KEY AUTOINCREMENT, file TEXT NOT NULL,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE);
  `);

  const get = (sql, ...a) => db.prepare(sql).get(...a);
  const all = (sql, ...a) => db.prepare(sql).all(...a);
  const run = (sql, ...a) => db.prepare(sql).run(...a);
  const tx = fn => {
    db.exec('BEGIN');
    try { const r = fn(); db.exec('COMMIT'); return r; }
    catch (e) { db.exec('ROLLBACK'); throw e; }
  };
  // Table names below are constants from this file, never user input.
  const uniqueSlug = (table, name, id = 0) => {
    const base = slugify(name);
    let slug = base;
    for (let n = 2; get(`SELECT 1 FROM ${table} WHERE slug = ? AND id <> ?`, slug, id); n++) slug = `${base}-${n}`;
    return slug;
  };
  const withImages = p => p && { ...p, images: all('SELECT id, file FROM images WHERE product_id = ? ORDER BY id', p.id) };

  const writeProduct = (p, { addImages = [], removeImages = [] } = {}) => {
    const slug = uniqueSlug('products', p.name, p.id || 0);
    const search = fold([p.name, p.brand, p.notes, p.family].join(' '));
    const v = [slug, p.name, p.brand, p.description, p.notes, p.family, p.audience, p.volume, p.price, p.published ? 1 : 0, search];
    let id = p.id;
    if (id) run(`UPDATE products SET slug=?, name=?, brand=?, description=?, notes=?, family=?, audience=?,
      volume=?, price=?, published=?, search=? WHERE id=?`, ...v, id);
    else id = Number(run(`INSERT INTO products (slug, name, brand, description, notes, family, audience,
      volume, price, published, search) VALUES (?,?,?,?,?,?,?,?,?,?,?)`, ...v).lastInsertRowid);
    run('DELETE FROM product_collections WHERE product_id = ?', id);
    for (const c of new Set(p.collections)) run(`INSERT INTO product_collections
      SELECT ?, id FROM collections WHERE id = ?`, id, c);
    for (const i of removeImages) run('DELETE FROM images WHERE id = ? AND product_id = ?', i, id);
    for (const f of addImages) run('INSERT INTO images (file, product_id) VALUES (?, ?)', f, id);
    return id;
  };

  const store = {
    close: () => db.close(),

    settings: () => Object.fromEntries(
      all("SELECT key, value FROM settings WHERE key NOT LIKE '\\_%' ESCAPE '\\'").map(r => [r.key, r.value])),
    set: (key, value) => run('INSERT INTO settings VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value),

    hasPassword: () => !!get("SELECT 1 FROM settings WHERE key = '_password'"),
    setPassword(password) {
      const salt = randomBytes(16).toString('hex');
      store.set('_password', `${salt}:${scryptSync(password, salt, 64).toString('hex')}`);
      run('DELETE FROM sessions');
    },
    checkPassword(password) {
      const [salt, hash] = get("SELECT value FROM settings WHERE key = '_password'").value.split(':');
      return timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(hash, 'hex'));
    },
    createSession() {
      const token = randomBytes(32).toString('hex');
      run('DELETE FROM sessions WHERE expires < ?', Date.now());
      run('INSERT INTO sessions VALUES (?, ?)', sha(token), Date.now() + SESSION_MS);
      return token;
    },
    validSession: token => !!token && !!get('SELECT 1 FROM sessions WHERE token = ? AND expires > ?', sha(token), Date.now()),
    endSession: token => run('DELETE FROM sessions WHERE token = ?', sha(token)),

    collections: () => all(`SELECT c.*, COUNT(p.id) AS total FROM collections c
      LEFT JOIN product_collections pc ON pc.collection_id = c.id
      LEFT JOIN products p ON p.id = pc.product_id AND p.published = 1
      GROUP BY c.id ORDER BY c.id`),
    collection: slug => get('SELECT * FROM collections WHERE slug = ?', slug),
    saveCollection({ id, name, description }) {
      const slug = uniqueSlug('collections', name, id || 0);
      if (id) run('UPDATE collections SET name = ?, description = ?, slug = ? WHERE id = ?', name, description, slug, id);
      else run('INSERT INTO collections (name, description, slug) VALUES (?, ?, ?)', name, description, slug);
    },
    deleteCollection: id => run('DELETE FROM collections WHERE id = ?', id),

    list({ collectionId, family, audience, q, sort, page = 1, perPage = PER_PAGE, hidden = false } = {}) {
      const where = [], args = [];
      const add = (sql, v) => { where.push(sql); args.push(v); };
      if (!hidden) where.push('p.published = 1');
      if (collectionId) add('p.id IN (SELECT product_id FROM product_collections WHERE collection_id = ?)', collectionId);
      if (family) add('p.family = ?', family);
      if (AUDIENCES.includes(audience)) add('p.audience = ?', audience);
      for (const word of fold(q || '').split(/\s+/).filter(Boolean).slice(0, 8)) add('instr(p.search, ?) > 0', word);
      const cond = where.length ? 'WHERE ' + where.join(' AND ') : '';
      const total = get(`SELECT COUNT(*) AS n FROM products p ${cond}`, ...args).n;
      const pages = Math.max(1, Math.ceil(total / perPage));
      const current = Math.min(Math.max(1, Math.trunc(page) || 1), pages);
      const order = Object.hasOwn(SORTS, sort) ? SORTS[sort] : SORTS.recent;
      const items = all(`SELECT p.* FROM products p ${cond} ORDER BY ${order} LIMIT ? OFFSET ?`,
        ...args, perPage, (current - 1) * perPage).map(withImages);
      return { items, total, pages, page: current };
    },
    families: collectionId => all(`SELECT DISTINCT family FROM products WHERE published = 1
      ${collectionId ? 'AND id IN (SELECT product_id FROM product_collections WHERE collection_id = ?)' : ''}
      ORDER BY family`, ...(collectionId ? [collectionId] : [])).map(r => r.family),
    product: slug => withImages(get('SELECT * FROM products WHERE slug = ?', slug)),
    productById: id => withImages(get('SELECT * FROM products WHERE id = ?', id)),
    productCollections: id => all(`SELECT c.* FROM collections c JOIN product_collections pc
      ON pc.collection_id = c.id WHERE pc.product_id = ? ORDER BY c.id`, id),
    saveProduct: (p, images) => tx(() => writeProduct(p, images)),
    deleteProduct: id => run('DELETE FROM products WHERE id = ?', id),
  };

  const seeded = get("SELECT value FROM settings WHERE key = '_seeded'")?.value;
  if (seeded !== '2') tx(() => {
    if (!seeded) {
      store.set('name', 'Ambrelune');
      store.set('contact', '');
    } else {
      // Première version (parfums) : on retire seulement les fiches de démonstration restées intactes.
      run(`DELETE FROM products WHERE brand = 'Ambrelune' AND price = ''
        AND description LIKE 'Un parfum %Fiche de démonstration, à modifier depuis l’espace admin.'
        AND id NOT IN (SELECT product_id FROM images)`);
      run(`DELETE FROM collections WHERE slug IN ('eaux-de-cologne', 'eaux-de-parfum', 'coffrets')
        AND id NOT IN (SELECT collection_id FROM product_collections)`);
    }
    if (!seeded || store.settings().tagline === 'Des parfums à découvrir, une note après l’autre.') store.set('tagline', TAGLINE);
    for (const c of collections) if (!store.collection(slugify(c.name))) store.saveCollection(c);
    if (!get('SELECT 1 FROM products')) {
      for (const p of products) writeProduct({ ...p, published: true, collections: p.collections.map(n => store.collection(slugify(n)).id) });
    }
    store.set('_seeded', '2');
  });
  return store;
}
