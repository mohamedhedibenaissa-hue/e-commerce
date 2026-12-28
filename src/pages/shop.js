import { html } from '../html.js';
import { t, tr, link, euros, count } from '../i18n.js';
import { api } from '../api/index.js';
import { cart } from '../cart.js';
import { selecting, showcase, lead } from '../selection.js';
import { illustration } from '../illustration.js';
import { brands } from '../marques.js';
import { drawing } from '../dessin.js';

const returns = settings => !showcase(settings) && html`<p class="final">${t('returns')}</p>`;
const PER_PAGE = 24, WAYS = ['express', 'on_order'];
export const picture = (p, lazy = true) => p.images[0]
  ? html`<img src="${api.imageUrl(p.images[0])}" alt=""${lazy ? html` loading="lazy"` : ''}>` : illustration(p);
export const delay = p => p.delivery === 'express' ? t('hours') : t('days', { a: p.lead_min_days, b: p.lead_max_days });
const available = p => p.delivery === 'on_order' || p.variants.some(v => v.stock > 0);
const inStock = p => p.variants.filter(v => p.delivery === 'on_order' || v.stock > 0);

const card = (p, settings) => html`<li><a class="card${available(p) ? '' : ' out'}" href="${link(`/article/${p.slug}`)}"><div class="pic">${picture(p)}</div>
<div class="cap"><h3>${tr(p, 'name')}</h3><strong>${euros(p.price_cents)}</strong>
<p class="when ${available(p) ? p.delivery : ''}">${available(p) ? delay(p) : t('soldOut')}</p><p class="has">${inStock(p).map(v => v.size).join(' ')}</p>${returns(settings)}</div></a></li>`;
const grid = (items, settings, cls = '') => html`<ul class="grid ${cls}">${items.map(p => card(p, settings))}</ul>`;

export function home({ data: { products, categories, settings } }) {
  const by = d => products.filter(p => p.delivery === d && available(p));
  const first = by('express').length || !by('on_order').length ? 'express' : 'on_order';
  // Les deux allures partagent l'écran : on bascule sans quitter la page.
  const mode = (d, title, text) => { const n = by(d).length; return html`<div class="mode" data-mode="${d}"${d === first ? '' : html` hidden`}><div class="say"><h1>${t(title).split('|').map(l => html`<span>${l} </span>`)}</h1><p>${t(n ? text : 'soon', lead(products))}</p></div>${n > 0 && grid(by(d).slice(0, 4), settings, 'four')}</div>`; };
  return { title: '', tone: first, body: html`<section class="allure"><fieldset class="switch"><legend>${t('pace')}</legend>${WAYS.map(d => html`<label><input type="radio" name="allure" value="${d}"${d === first ? html` checked` : ''}><span>${t(d)}</span></label>`)}</fieldset>
${mode('express', 'expressTitle', selecting(settings) ? 'inStock' : 'expressText')}${mode('on_order', 'orderTitle', 'orderText')}</section>
<nav class="cats" aria-label="${t('categories')}">${categories.map((c, i) => html`<a href="${link('/boutique')}?categorie=${c.slug}"><h2>${tr(c, 'name')}</h2><span>${count(products.filter(p => p.category_id === c.id).length)}</span>
<div class="pic">${picture(products.find(p => p.category_id === c.id) || { images: [], id: i, category: c.slug })}</div></a>`)}<a href="${link('/marques')}"><h2>${t('brands')}</h2><span>${t('models', { n: brands.reduce((n, b) => n + b.models.length, 0) })}</span>
<div class="pic">${drawing(brands[0].models[0].shape, brands[0].models[0].refs[0].tones)}</div></a></nav>
${(settings.shop_open || selecting(settings)) && html`<section class="wrap how"><h2>${t('how')}</h2><ol>${(selecting(settings) ? ['pick1', 'pick2', 'pick3'] : ['how1', 'how2', 'how3']).map(k => html`<li><h3>${t(k)}</h3><p>${t(k === 'how2' && settings.whatsapp ? 'waHow' : `${k}Text`)}</p></li>`)}</ol>${!showcase(settings) && html`<p><a href="${link('/infos/livraison')}">${t('returns')}</a></p>`}</section>`}`,
    mount: root => root.querySelector('.switch').addEventListener('change', e => {
      document.body.dataset.tone = e.target.value;
      for (const m of root.querySelectorAll('[data-mode]')) m.hidden = m.dataset.mode !== e.target.value;
    }) };
}

export function list({ data: { products, categories, settings }, query, go }) {
  const get = k => query.get(k) || '';
  const way = WAYS.includes(get('delai')) ? get('delai') : '';
  const category = slug => categories.find(x => x.slug === slug), c = category(get('categorie'));
  const url = changes => {
    const q = new URLSearchParams(query); q.delete('page');
    for (const [k, v] of Object.entries(changes)) if (v) q.set(k, v); else q.delete(k);
    return link('/boutique') + (q.size ? `?${q}` : '');
  };
  const within = slug => products.filter(p => (!category(slug) || p.category_id === category(slug).id) && (!way || p.delivery === way));
  const search = (slug, size) => within(slug).filter(p => !size || inStock(p).some(v => v.size === size));
  const sizesOf = slug => [...new Set(within(slug).flatMap(p => p.variants.map(v => v.size)))].sort((a, b) => {
    const order = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'], [x, y] = [order.indexOf(a), order.indexOf(b)];
    return x >= 0 && y >= 0 ? x - y : a.localeCompare(b, 'fr', { numeric: true });
  });
  const items = search(get('categorie'), get('taille'));
  if (get('tri') === 'prix') items.sort((a, b) => a.price_cents - b.price_cents);
  if (get('tri') === 'prix-desc') items.sort((a, b) => b.price_cents - a.price_cents);
  const pages = Math.max(1, Math.ceil(items.length / PER_PAGE)), page = Math.min(pages, Math.max(1, parseInt(get('page')) || 1));
  const sorts = [['', t('newest')], ['prix', t('cheap')], ['prix-desc', t('dear')]];
  const chips = (label, name, values, now) => html`<fieldset class="chips"><legend>${label}</legend>${values.map(([v, l]) => html`<label><input type="radio" name="${name}" value="${v}"${v === now ? html` checked` : ''}><span>${l}</span></label>`)}</fieldset>`;
  const sizeChips = (slug, now) => chips(t('size'), 'taille', [['', t('all')], ...sizesOf(slug).map(s => [s, s])], now);
  const see = n => n === 1 ? t('seeOne') : n ? t('seeCount', { n }) : t('none');
  const active = [c && ['categorie', tr(c, 'name')], get('taille') && ['taille', `${t('size')} ${get('taille')}`], get('tri') && ['tri', sorts.find(s => s[0] === get('tri'))?.[1]]].filter(x => x && x[1]);
  const title = c ? tr(c, 'name') : t('shop');
  return { title, tone: way, body: html`<div class="band"><h1>${title}</h1>
<nav class="switch" aria-label="${t('delivery')}">${[['', t('all')], ['express', t('express')], ['on_order', t('on_order')]].map(([v, l]) => html`<a href="${url({ delai: v, taille: '' })}"${v === way ? html` aria-current="page"` : ''}>${l}</a>`)}</nav></div>
<div class="tools-row"><span role="status">${count(items.length)}</span>${active.map(([k, l]) => html`<a class="chip" href="${url({ [k]: '', ...(k === 'categorie' && { taille: '' }) })}" aria-label="${t('remove', { n: l })}">${l}<i aria-hidden="true">×</i></a>`)}<button data-open="filters">${t('filter')}</button></div>
${items.length ? grid(items.slice((page - 1) * PER_PAGE, page * PER_PAGE), settings) : html`<div class="wrap empty"><p class="big">${products.length ? t('none') : t('soon')}</p><a class="btn" href="${link('/boutique')}">${t('clear')}</a></div>`}
${pages > 1 && html`<nav class="pager" aria-label="${t('pages')}">${page > 1 && html`<a href="${url({ page: page - 1 })}">${t('prev')}</a>`}<span>${page} / ${pages}</span>${page < pages && html`<a href="${url({ page: page + 1 })}">${t('next')}</a>`}</nav>`}
<dialog class="sheet" id="filters" aria-label="${t('filter')}"><form class="panel"><div class="bar"><h2>${t('filter')}</h2><button type="button" data-close>${t('close')}</button></div>
<div class="lines">${chips(t('category'), 'categorie', [['', t('all')], ...categories.map(x => [x.slug, tr(x, 'name')])], c ? c.slug : '')}<div class="size-slot">${sizeChips(get('categorie'), get('taille'))}</div>${chips(t('sort'), 'tri', sorts, get('tri'))}</div>
<button class="btn wide">${see(items.length)}</button></form></dialog>`,
    mount(root) {
      const f = root.querySelector('#filters form'), send = f.querySelector('.btn');
      f.addEventListener('change', e => {
        if (e.target.name === 'categorie') f.querySelector('.size-slot').innerHTML = sizeChips(f.categorie.value, sizesOf(f.categorie.value).includes(f.taille.value) ? f.taille.value : '');
        const n = search(f.categorie.value, f.taille.value).length;
        send.textContent = see(n); send.disabled = !n;
      });
      f.addEventListener('submit', e => { e.preventDefault(); f.closest('dialog').close(); go(url({ categorie: f.categorie.value, taille: f.taille.value, tri: f.tri.value })); });
    } };
}

export function product({ data: { products, categories, settings }, arg }) {
  const p = products.find(x => x.slug === arg);
  if (!p) return null;
  const c = categories.find(x => x.id === p.category_id), express = p.delivery === 'express', open = available(p);
  const more = products.filter(x => x.category_id === p.category_id && x.id !== p.id).slice(0, 4);
  const single = p.variants.length === 1 && open;
  const fee = settings.shipping_cents != null && html`<p>${t('fee', { p: euros(settings.shipping_cents) })} ${settings.free_shipping_from_cents != null && t('feeFree', { p: euros(settings.free_shipping_from_cents) })}</p>`;
  return { title: tr(p, 'name'), body: html`<article class="product"><div class="photos"><div class="gallery morph${p.images.length > 1 ? ' many' : ''}"${p.images.length > 1 ? html` tabindex="0"` : ''}>${p.images.length ? p.images.map((src, n) => html`<div class="pic"><img src="${api.imageUrl(src)}" alt="${tr(p, 'name')}, ${t('photo', { n: n + 1 })}"${n ? html` loading="lazy"` : ''}></div>`) : html`<div class="pic">${picture(p)}</div>`}</div>
${p.images.length > 1 && html`<p class="place" aria-hidden="true">1 / ${p.images.length}</p>`}</div>
<div class="info"><p><a href="${link('/boutique')}?categorie=${c.slug}">${tr(c, 'name')}</a>${p.brand && `, ${p.brand}`}</p><h1>${tr(p, 'name')}</h1>
<p class="price">${euros(p.price_cents)} <small>${t('tax')}</small></p>
<form><fieldset class="chips sizes"><legend>${t('size')}</legend>${p.variants.map(v => { const out = express && !v.stock; return html`<label><input type="radio" name="size" value="${v.id}" required${out ? html` disabled` : ''}${single ? html` checked` : ''}><span>${v.size}${out && html`<small>${t('soldOut')}</small>`}</span></label>`; })}</fieldset>
<p class="stock" role="status"></p><div class="buy"><button class="btn wide"${open ? '' : html` disabled`}>${!open ? t('soldOut') : single ? t('addPrice', { p: euros(p.price_cents) }) : t('pickSize')}</button></div>${returns(settings)}</form>
<div class="promise ${p.delivery}"><strong>${t(p.delivery)}, ${delay(p)}</strong><p>${t(!express ? 'orderText' : selecting(settings) ? 'inStock' : 'expressText', { a: p.lead_min_days, b: p.lead_max_days })}</p></div>
${tr(p, 'description') && html`<details open><summary>${t('description')}</summary><p class="text">${tr(p, 'description')}</p></details>`}
<details><summary>${t(showcase(settings) ? 'shipping' : 'ship')}</summary>${fee}<p>${!showcase(settings) && t('returnsText')} <a href="${link('/infos/livraison')}">${t(showcase(settings) ? 'shipping' : 'ship')}</a></p></details></div></article>
${more.length > 0 && html`<section class="more"><h2>${t('more')}</h2>${grid(more, settings, 'row')}</section>`}`,
    mount(root) {
      const form = root.querySelector('form'), status = root.querySelector('.stock'), button = form.querySelector('.btn'), sizes = form.querySelector('.sizes');
      const place = root.querySelector('.place'), gallery = root.querySelector('.gallery');
      form.addEventListener('change', () => {
        const v = p.variants.find(x => x.id === Number(form.size.value));
        button.textContent = t('addPrice', { p: euros(p.price_cents) });
        status.textContent = express && v.stock <= 3 ? t('left', { n: v.stock }) : '';
        sizes.classList.remove('ask');
      });
      // Message traduit plutôt que celui du navigateur.
      form.addEventListener('invalid', e => { e.preventDefault(); status.textContent = t('pickSize'); sizes.classList.add('ask'); form.scrollIntoView({ block: 'center' }); }, true);
      form.addEventListener('submit', e => { e.preventDefault(); cart.add(Number(form.size.value)); document.getElementById('drawer').showModal(); });
      if (place) gallery.addEventListener('scroll', () => { place.textContent = `${Math.round(gallery.scrollLeft / gallery.clientWidth) + 1} / ${p.images.length}`; }, { passive: true });
    } };
}
