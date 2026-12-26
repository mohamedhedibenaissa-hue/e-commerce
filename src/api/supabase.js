import { createClient } from '@supabase/supabase-js';

const db = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_KEY, { auth: { storageKey: 'allant-admin' } });
const fail = (code, detail) => Object.assign(new Error(code), { code, detail });
const ok = ({ data, error }) => { if (error) throw fail(error.message, error.details); return data; };

export const imageUrl = path => db.storage.from('products').getPublicUrl(path).data.publicUrl;
const shape = p => ({ ...p, category: p.categories?.slug, variants: p.variants.sort((a, b) => a.position - b.position) });
// PostgREST limite chaque réponse à 1000 lignes : on lit page par page.
async function allProducts(filter) {
  const out = [];
  for (let from = 0; ; from += 500) {
    const rows = ok(await filter(db.from('products').select('*, categories(slug), variants(*)')).order('id', { ascending: false }).range(from, from + 499));
    out.push(...rows.map(shape));
    if (rows.length < 500) return out;
  }
}
const categories = async () => ok(await db.from('categories').select('*').order('position').order('id'));
export const settings = async () => ok(await db.from('settings').select('*').single());

export async function catalogue() {
  const [s, c, products] = await Promise.all([settings(), categories(), allProducts(q => q.eq('published', true))]);
  return { settings: s, categories: c, products };
}

async function call(name, body) {
  const { data, error } = await db.functions.invoke(name, { body });
  if (!error) return data;
  let info;
  try { info = await error.context.json(); } catch { /* réponse absente ou illisible */ }
  throw fail(info?.error || 'server', info?.detail);
}
export const createOrder = body => call('create-order', body);
export const withdraw = body => call('request-withdrawal', body);

/* ---------- Admin ---------- */
export async function isAdmin() {
  const { data } = await db.auth.getSession();
  return !!data.session && ok(await db.rpc('is_admin')) === true;
}
export async function login(email, password) {
  ok(await db.auth.signInWithPassword({ email, password }));
  if (await isAdmin()) return true;
  await db.auth.signOut();
  return false;
}
export const logout = () => db.auth.signOut();
export async function orders(status, page) {
  let q = db.from('orders').select('id, number, status, name, total_cents, created_at', { count: 'exact' }).order('created_at', { ascending: false }).range(page * 30, page * 30 + 29);
  if (status) q = q.eq('status', status);
  const { data, error, count } = await q;
  if (error) throw fail(error.message);
  return { rows: data, total: count };
}
export async function countOrders(status) {
  const { count, error } = await db.from('orders').select('id', { count: 'exact', head: true }).eq('status', status);
  if (error) throw fail(error.message);
  return count;
}
export const order = async id => ok(await db.from('orders').select('*, order_items(*), order_events(*), withdrawals(*)').eq('id', id).single());
export const setStatus = async (id, status) => ok(await db.rpc('set_order_status', { p_order: id, p_status: status }));
export const products = () => allProducts(q => q);
export const adminCategories = categories;
export const saveProduct = async p => ok(await db.rpc('save_product', { p }));
export async function deleteProduct(p) {
  ok(await db.from('products').delete().eq('id', p.id));
  await removeImages(p.images);
}
export async function uploadImage(blob) {
  const path = `${crypto.randomUUID()}.jpg`;
  ok(await db.storage.from('products').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' }));
  return path;
}
export const removeImages = async paths => { if (paths.length) await db.storage.from('products').remove(paths); };
export const saveSettings = async s => ok(await db.from('settings').update(s).eq('id', 1).select().single());
export const saveCategory = async ({ id, ...c }) => ok(await (id ? db.from('categories').update(c).eq('id', id) : db.from('categories').insert(c)).select().single());
export const withdrawals = async () => ok(await db.from('withdrawals').select('*, orders(id, number, email)').order('created_at', { ascending: false }).limit(200));
export const handleWithdrawal = async (id, handled) => ok(await db.from('withdrawals').update({ handled }).eq('id', id));
