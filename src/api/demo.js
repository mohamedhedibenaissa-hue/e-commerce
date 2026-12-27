// Imite Supabase dans le navigateur, pour présenter le site avant la création des comptes.
const cats = [{ id: 1, slug: 'vetements', name_fr: 'Vêtements', name_en: 'Clothing', position: 1 }, { id: 2, slug: 'sneakers', name_fr: 'Sneakers', name_en: 'Sneakers', position: 2 }, { id: 3, slug: 'accessoires', name_fr: 'Accessoires', name_en: 'Accessories', position: 3 }];
const rows = [
  ['T-shirt Rivage', 'Rivage T-shirt', 1, 'tshirt', 3200, 'express', 'S M L XL'], ['Sneaker Tempo', 'Tempo Sneaker', 2, 'shoe', 9500, 'express', '39 40 41 42 43'],
  ['Sac Atelier', 'Atelier Bag', 3, 'bag', 7800, 'on_order', 'Unique'], ['Sweat Brume', 'Brume Hoodie', 1, 'hoodie', 6400, 'on_order', 'S M L'],
  ['Sneaker Palier', 'Palier High-top', 2, 'high', 11000, 'on_order', '40 41 42 43 44'], ['Casquette Sillon', 'Sillon Cap', 3, 'cap', 2800, 'express', 'Unique'],
  ['Pantalon Quai', 'Quai Trousers', 1, 'pants', 5900, 'express', '38 40 42 44'], ['Sneaker Galet', 'Galet Sneaker', 2, 'shoe', 8900, 'on_order', '36 37 38 39'],
  ['T-shirt Phare', 'Phare T-shirt', 1, 'tshirt', 3400, 'on_order', 'S M L XL'], ['Sneaker Relais', 'Relais High-top', 2, 'high', 10500, 'express', '40 41 42'],
  ['Sac Détour', 'Détour Bag', 3, 'bag', 8400, 'express', 'Unique'], ['Casquette Large', 'Large Cap', 3, 'cap', 3000, 'on_order', 'Unique'],
];
let next = 1000;
let list = rows.map(([name_fr, name_en, category_id, shape, price_cents, delivery, sizes], i) => ({
  id: i + 1, slug: name_fr.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-'), name_fr, name_en, category_id, shape, tone: [1, 2, 3, 0, 2, 2, 3, 3, 1, 0, 1, 0][i], price_cents, delivery, brand: '',
  description_fr: 'Fiche d’exemple. Votre texte de présentation apparaîtra ici : matières, coupe, entretien.', description_en: 'Sample page. Your own description goes here: fabric, fit, care.',
  lead_min_days: 10, lead_max_days: 15, images: [], published: true,
  variants: sizes.split(' ').map((size, n) => ({ id: (i + 1) * 10 + n, size, stock: (i + n * 2) % 5, position: n })),
})).reverse();
let conf = { id: 1, shop_open: true, shipping_cents: 1000, free_shipping_from_cents: 10000, payment_fr: 'Exemple : virement bancaire sous 5 jours, avec le numéro de commande en référence.', payment_en: 'Example: bank transfer within 5 days, quoting your order number.',
  contact_email: 'contact@exemple.fr', whatsapp: '33639980000', phone: '', legal_name: '', legal_form: '', address: '', siret: '', vat: '', director: '', mediator: '' };
let asked = [];
// Commandes d'exemple, une par étape, pour montrer l'admin.
const ago = h => new Date(Date.now() - h * 3600e3).toISOString();
let saved = [['Camille Exemple', 'new', 2, [2, 1]], ['Alex Exemple', 'new', 5, [5]], ['Noa Exemple', 'paid', 20, [7, 6]], ['Sacha Exemple', 'prepared', 27, [10]], ['Lou Exemple', 'shipped', 50, [4]], ['Charlie Exemple', 'delivered', 170, [11]]].map(([name, status, h, ids], n) => {
  const items = ids.map(id => list.find(p => p.id === id)), subtotal_cents = items.reduce((s, p) => s + p.price_cents, 0), shipping_cents = subtotal_cents >= 10000 ? 0 : 1000;
  const steps = ['new', 'paid', 'prepared', 'shipped', 'delivered'];
  return { id: `exemple-${n + 1}`, number: `TT-EXEMPLE${n + 1}`, status, name, email: 'client@exemple.fr', phone: '06 00 00 00 00', address: '1 rue de l’Exemple', address2: '', zip: '75000', city: 'Paris', country: 'FR', relay: '', note: '', created_at: ago(h), subtotal_cents, shipping_cents, total_cents: subtotal_cents + shipping_cents,
    order_items: items.map(p => ({ name: p.name_fr, size: p.variants[0].size, delivery: p.delivery, lead_min_days: p.lead_min_days, lead_max_days: p.lead_max_days, price_cents: p.price_cents, qty: 1, variant_id: p.variants[0].id })),
    order_events: steps.slice(0, steps.indexOf(status) + 1).map((s, i) => ({ status: s, at: ago(h - i * h / 8) })) };
});
const at = () => new Date().toISOString(), copy = x => structuredClone(x);
const fail = (code, detail) => { throw Object.assign(new Error(code), { code, detail }); };
const full = p => ({ ...p, category: cats.find(c => c.id === p.category_id)?.slug });

export const imageUrl = path => path;
export const settings = async () => copy(conf);
export const catalogue = async () => copy({ settings: conf, categories: cats, products: list.filter(p => p.published).map(full) });
export async function createOrder(b) {
  if (!conf.shop_open) fail('shop_closed');
  const items = b.items.map(i => { const p = list.find(x => x.variants.some(v => v.id === i.variant_id)); return { p, v: p?.variants.find(v => v.id === i.variant_id), qty: i.qty }; });
  for (const { p, v, qty } of items) if (!p) fail('unavailable'); else if (p.delivery === 'express' && v.stock < qty) fail('out_of_stock', `${p.name_fr} (${v.size})`);
  for (const { p, v, qty } of items) if (p.delivery === 'express') v.stock -= qty;
  const subtotal_cents = items.reduce((n, i) => n + i.p.price_cents * i.qty, 0);
  const o = { ...b, id: crypto.randomUUID(), number: `TT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, status: 'new', created_at: at(), subtotal_cents, total_cents: b.expected_total_cents, shipping_cents: b.expected_total_cents - subtotal_cents,
    order_items: items.map(({ p, v, qty }) => ({ name: p.name_fr, size: v.size, delivery: p.delivery, lead_min_days: p.lead_min_days, lead_max_days: p.lead_max_days, price_cents: p.price_cents, qty, variant_id: v.id })), order_events: [{ status: 'new', at: at() }] };
  saved.unshift(o);
  return { number: o.number, total_cents: o.total_cents };
}
export async function withdraw(b) {
  const o = saved.find(x => x.number === b.number.trim().toUpperCase() && x.email.toLowerCase() === b.email.trim().toLowerCase()) || fail('order_not_found');
  if (!asked.some(w => w.order_id === o.id)) asked.unshift({ id: next++, order_id: o.id, name: b.name, message: b.message, handled: false, created_at: at() });
  return { number: o.number, at: at(), mailed: false };
}
let logged = false;
export const isAdmin = async () => logged;
export const login = async () => (logged = true);
export const logout = async () => { logged = false; };
export const orders = async (status, page) => { const r = saved.filter(o => !status || o.status === status); return copy({ rows: r.slice(page * 30, page * 30 + 30), total: r.length }); };
export const countOrders = async status => saved.filter(o => o.status === status).length;
export const order = async id => { const o = saved.find(x => x.id === id) || fail('order_not_found'); return copy({ ...o, withdrawals: asked.find(w => w.order_id === id) || null }); };
export async function setStatus(id, status) {
  const o = saved.find(x => x.id === id);
  if (status === 'cancelled') for (const i of o.order_items) if (i.delivery === 'express') for (const p of list) for (const v of p.variants) if (v.id === i.variant_id) v.stock += i.qty;
  o.status = status; o.order_events.push({ status, at: at() });
}
export const products = async () => copy(list.map(full));
export const adminCategories = async () => copy(cats);
export async function saveProduct(p) {
  const old = list.find(x => x.id === p.id), item = { ...old, ...p, id: p.id || next++, variants: p.variants.map((v, position) => ({ id: v.id || next++, size: v.size, stock: v.stock, position })) };
  if (old) list = list.map(x => x === old ? item : x); else list.unshift(item);
  return item.id;
}
export const deleteProduct = async p => { list = list.filter(x => x.id !== p.id); };
export const uploadImage = blob => new Promise(done => { const r = new FileReader(); r.onload = () => done(r.result); r.readAsDataURL(blob); });
export const removeImages = async () => {};
export const saveSettings = async s => copy(conf = { ...conf, ...s });
export async function saveCategory(c) { const old = cats.find(x => x.id === c.id); if (old) Object.assign(old, c); else cats.push({ ...c, id: next++ }); }
export const withdrawals = async () => copy(asked.map(w => ({ ...w, orders: saved.find(o => o.id === w.order_id) })));
export const handleWithdrawal = async (id, handled) => { asked.find(w => w.id === id).handled = handled; };
