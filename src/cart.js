const KEY = 'twotwo-cart';
let lines = [];
try { lines = JSON.parse(localStorage.getItem(KEY)) || []; } catch { /* panier illisible : on repart de zéro */ }
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* navigation privée */ }
  dispatchEvent(new Event('cart'));
};
addEventListener('storage', e => {
  if (e.key !== KEY) return;
  try { lines = JSON.parse(e.newValue) || []; } catch { lines = []; }
  dispatchEvent(new Event('cart'));
});
const limit = (p, v) => p.delivery === 'express' ? Math.min(10, v.stock) : 10;

export const cart = {
  add(variantId) { this.set(variantId, (lines.find(l => l.id === variantId)?.qty || 0) + 1); },
  set(variantId, qty) {
    const line = lines.find(l => l.id === variantId);
    if (qty < 1) lines = lines.filter(l => l.id !== variantId);
    else if (line) line.qty = qty;
    else lines.push({ id: variantId, qty });
    save();
  },
  clear() { lines = []; save(); },
  /** La livraison offerte ne vaut que pour la France. Croise le panier avec le catalogue : prix à jour, articles disparus écartés, quantités bornées au stock. */
  read({ products, settings }, country = 'FR') {
    const items = lines.flatMap(({ id, qty }) => {
      const p = products.find(x => x.variants.some(v => v.id === id)), v = p?.variants.find(x => x.id === id);
      const max = p ? limit(p, v) : 0;
      return max ? [{ p, v, max, qty: Math.min(qty, max) }] : [];
    });
    const subtotal = items.reduce((n, i) => n + i.p.price_cents * i.qty, 0);
    const free = country === 'FR' && settings.free_shipping_from_cents != null && subtotal >= settings.free_shipping_from_cents;
    const shipping = free ? 0 : settings.shipping_cents ?? 0;
    const toFree = settings.free_shipping_from_cents > 0 ? { left: Math.max(0, settings.free_shipping_from_cents - subtotal), part: Math.min(100, Math.round(subtotal / settings.free_shipping_from_cents * 100)) } : null;
    return { items, subtotal, shipping, toFree, total: subtotal + shipping, count: items.reduce((n, i) => n + i.qty, 0),
      mixed: new Set(items.map(i => i.p.delivery)).size > 1 };
  },
};
