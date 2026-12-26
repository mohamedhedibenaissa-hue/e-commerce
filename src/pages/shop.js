import { html } from '../html.js';
import { t, tr, link, euros, count } from '../i18n.js';
import { api } from '../api/index.js';
import { cart } from '../cart.js';
import { illustration } from '../illustration.js';

const PER_PAGE = 24;
export const picture = (p, lazy = true) => p.images[0]
  ? html`<img src="${api.imageUrl(p.images[0])}" alt=""${lazy ? html` loading="lazy"` : ''}>` : illustration(p);
export const delay = p => p.delivery === 'express' ? t('hours') : t('days', { a: p.lead_min_days, b: p.lead_max_days });
const available = p => p.delivery === 'on_order' || p.variants.some(v => v.stock > 0);

const card = p => html`<li><a class="card" href="${link(`/article/${p.slug}`)}"><div class="pic">${picture(p)}</div>
<div class="row"><h3>${tr(p, 'name')}</h3><strong>${euros(p.price_cents)}</strong></div>
<p class="${p.delivery}">${available(p) ? html`<span class="long">${t(p.delivery)}, </span>${delay(p)}` : t('soldOut')}</p></a></li>`;
const grid = (items, swipe) => html`<ul class="grid ${swipe ? 'swipe' : ''}">${items.map(card)}</ul>`;

export function home({ data: { products, categories } }) {
  const by = d => products.filter(p => p.delivery === d && available(p)).slice(0, 4);
  const panel = (d, title, text) => html`<a class="way ${d}" href="${link('/boutique')}?delai=${d}"><div><h2>${title}</h2><p>${text}</p><span>${t('seeAll')}</span></div></a>`;
  const strip = (d, title) => by(d).length > 0 && html`<section class="wrap"><div class="bar"><h2>${title}</h2><a href="${link('/boutique')}?delai=${d}">${t('seeAll')}</a></div>${grid(by(d), true)}</section>`;
  return { title: '', body: html`<div class="wrap hero"><h1>${t('hero')}</h1></div>
<div class="ways">${panel('express', t('expressTitle'), t('expressText'))}${panel('on_order', t('orderTitle'), t('orderText'))}</div>
<section class="wrap"><h2>${t('categories')}</h2><ul class="cats">${categories.map((c, i) => html`<li><a href="${link('/boutique')}?categorie=${c.slug}">
<div class="pic">${picture(products.find(p => p.category_id === c.id) || { images: [], id: i, category: c.slug })}</div><h3>${tr(c, 'name')}</h3></a></li>`)}</ul></section>
${strip('express', t('express'))}${strip('on_order', t('on_order'))}${!products.length && html`<p class="wrap">${t('soon')}</p>`}` };
}

export function list({ data: { products, categories }, query, go }) {
  const get = k => query.get(k) || '';
  const c = categories.find(x => x.slug === get('categorie')), way = ['express', 'on_order'].includes(get('delai')) ? get('delai') : '';
  const url = changes => {
    const q = new URLSearchParams(query); q.delete('page');
    for (const [k, v] of Object.entries(changes)) if (v) q.set(k, v); else q.delete(k);
    return link('/boutique') + (q.size ? `?${q}` : '');
  };
  const base = products.filter(p => (!c || p.category_id === c.id) && (!way || p.delivery === way));
  const inStock = p => p.variants.filter(v => p.delivery === 'on_order' || v.stock > 0);
  const sizes = [...new Set(base.flatMap(p => p.variants.map(v => v.size)))].sort((a, b) => {
    const order = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'], [x, y] = [order.indexOf(a), order.indexOf(b)];
    return x >= 0 && y >= 0 ? x - y : a.localeCompare(b, 'fr', { numeric: true });
  });
  const items = base.filter(p => !get('taille') || inStock(p).some(v => v.size === get('taille')));
  if (get('tri') === 'prix') items.sort((a, b) => a.price_cents - b.price_cents);
  if (get('tri') === 'prix-desc') items.sort((a, b) => b.price_cents - a.price_cents);
  const pages = Math.max(1, Math.ceil(items.length / PER_PAGE)), page = Math.min(pages, Math.max(1, parseInt(get('page')) || 1));
  const select = (label, key, values) => html`<label>${label}<select name="${key}">${values.map(([v, l]) => html`<option value="${v}"${v === get(key) ? html` selected` : ''}>${l}</option>`)}</select></label>`;
  const title = c ? tr(c, 'name') : t('shop');
  return { title, body: html`<div class="wrap page"><h1>${title}</h1>
<nav class="tabs" aria-label="${t('delivery')}">${[['', t('all')], ['express', `${t('express')}, ${t('hours')}`], ['on_order', t('on_order')]].map(([v, l]) => html`<a href="${url({ delai: v, taille: '' })}"${v === way ? html` aria-current="page"` : ''}>${l}</a>`)}</nav>
<form class="filters">${select(t('category'), 'categorie', [['', t('all')], ...categories.map(x => [x.slug, tr(x, 'name')])])}${select(t('size'), 'taille', [['', t('all')], ...sizes.map(s => [s, s])])}
${select(t('sort'), 'tri', [['', t('newest')], ['prix', t('cheap')], ['prix-desc', t('dear')]])}<span role="status">${count(items.length)}</span></form>
${items.length ? grid(items.slice((page - 1) * PER_PAGE, page * PER_PAGE)) : html`<p>${products.length ? t('none') : t('soon')} <a href="${link('/boutique')}">${t('clear')}</a></p>`}
${pages > 1 && html`<nav class="pager" aria-label="${t('pages')}">${page > 1 && html`<a href="${url({ page: page - 1 })}">${t('prev')}</a>`}<span>${page} / ${pages}</span>${page < pages && html`<a href="${url({ page: page + 1 })}">${t('next')}</a>`}</nav>`}</div>`,
    mount: root => root.querySelector('.filters').addEventListener('change', async e => {
      const { name, value } = e.target;
      await go(url({ [name]: value, ...(name === 'categorie' && { taille: '' }) }), { keep: true });
      document.querySelector(`.filters [name=${name}]`)?.focus({ preventScroll: true });
    }) };
}

export function product({ data: { products, categories }, arg }) {
  const p = products.find(x => x.slug === arg);
  if (!p) return null;
  const c = categories.find(x => x.id === p.category_id), express = p.delivery === 'express';
  const more = products.filter(x => x.category_id === p.category_id && x.id !== p.id).slice(0, 4);
  const single = p.variants.length === 1 && available(p);
  return { title: tr(p, 'name'), body: html`<div class="wrap page"><article class="product"><div class="photos"><div class="gallery morph"${p.images.length > 1 ? html` tabindex="0"` : ''}>${p.images.length ? p.images.map((src, n) => html`<div class="pic"><img src="${api.imageUrl(src)}" alt="${tr(p, 'name')}, ${t('photo', { n: n + 1 })}"${n ? html` loading="lazy"` : ''}></div>`) : html`<div class="pic">${picture(p)}</div>`}</div>
${p.images.length > 1 && html`<div class="thumbs">${p.images.map((src, n) => html`<button data-photo="${n}" aria-label="${t('photo', { n: n + 1 })}"><img src="${api.imageUrl(src)}" alt=""></button>`)}</div>`}</div>
<div class="info"><p><a href="${link('/boutique')}?categorie=${c.slug}">${tr(c, 'name')}</a></p><h1>${tr(p, 'name')}</h1>${p.brand && html`<p>${p.brand}</p>`}
<p class="price">${euros(p.price_cents)}<small>${t('tax')}</small></p>
<p class="when ${p.delivery}"><strong>${t(p.delivery)}, ${delay(p)}</strong><br>${t(express ? 'expressText' : 'orderText')}</p>
<form><fieldset class="sizes"><legend>${t('size')}</legend>${p.variants.map(v => { const out = express && !v.stock; return html`<label><input type="radio" name="size" value="${v.id}" required${out ? html` disabled` : ''}${single ? html` checked` : ''}><span>${v.size}${out && html`<small>${t('soldOut')}</small>`}</span></label>`; })}</fieldset>
<p class="stock" role="status"></p><div class="buy"><strong>${euros(p.price_cents)}</strong><button class="btn wide"${available(p) ? '' : html` disabled`}>${available(p) ? t('add') : t('soldOut')}</button></div></form>
<p class="text">${tr(p, 'description')}</p><p><a href="${link('/infos/livraison')}">${t('returns')}</a></p></div></article>
${more.length > 0 && html`<section><h2>${t('more')}</h2>${grid(more, true)}</section>`}</div>`,
    mount(root) {
      const form = root.querySelector('form'), status = root.querySelector('.stock');
      form.addEventListener('change', () => {
        const v = p.variants.find(x => x.id === Number(form.size.value));
        status.textContent = express && v.stock <= 3 ? t('left', { n: v.stock }) : '';
      });
      // Message traduit plutôt que celui du navigateur.
      form.addEventListener('invalid', e => { e.preventDefault(); status.textContent = t('pickSize'); form.scrollIntoView({ block: 'center' }); }, true);
      form.addEventListener('submit', e => { e.preventDefault(); cart.add(Number(form.size.value)); document.getElementById('drawer').showModal(); });
      root.querySelector('.thumbs')?.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { const g = root.querySelector('.gallery'); g.scrollTo({ left: g.clientWidth * b.dataset.photo, behavior: 'smooth' }); } });
    } };
}
