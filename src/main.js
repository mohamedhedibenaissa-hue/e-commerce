import { html } from './html.js';
import { i18n, t, tr, link, euros, problem } from './i18n.js';
import { api, catalogue, DEMO } from './api/index.js';
import { cart } from './cart.js';
import * as shop from './pages/shop.js';
import * as checkout from './pages/checkout.js';
import { legal } from './pages/legal.js';

const app = document.getElementById('app');
const logo = html`<svg class="logo" viewBox="0 0 150 40" role="img" aria-label="Allant"><text x="0" y="32">A</text><path d="M35.500 4h6L35 32h-6z"/><path class="bar" d="M46.500 4h6L46 32h-6z"/><text x="52" y="32">ant</text></svg>`;
let current = 0, frame = '';

const routes = [
  [/^\/$/, shop.home], [/^\/boutique$/, shop.list], [/^\/article\/([a-z0-9-]+)$/, shop.product],
  [/^\/commande$/, checkout.form], [/^\/merci$/, checkout.thanks], [/^\/retractation$/, checkout.withdrawal], [/^\/infos\/([a-z]+)$/, legal],
];
const lost = () => ({ title: t('lost'), body: html`<div class="wrap page"><h1>${t('lost')}</h1><p>${t('lostText')}</p><a class="btn" href="${link('/')}">${t('home')}</a></div>` });

function layout(data, path) {
  const other = i18n.lang === 'en' ? 'fr' : 'en';
  const swap = (other === 'en' ? '/en' : '') + (path === '/' && other === 'en' ? '' : path) + location.search;
  return html`<a class="skip" href="#main">${t('skip')}</a>
${DEMO && html`<p class="demo">${t('demo')} <a href="/admin">Admin</a></p>`}
<header class="top"><div class="wrap"><a class="brand" href="${link('/')}">${logo}</a>
<nav aria-label="${t('categories')}">${data.categories.map(c => html`<a href="${link('/boutique')}?categorie=${c.slug}">${tr(c, 'name')}</a>`)}</nav>
<div class="tools"><a href="${swap}" lang="${other}" hreflang="${other}">${other === 'en' ? 'English' : 'Français'}</a><button class="cart-btn" data-cart>${t('cart')} <b id="cart-count"></b></button></div></div></header>
<main id="main" tabindex="-1"></main>
<footer><div class="wrap"><div>${logo}<p>${t('footer')}</p></div>
<nav aria-label="${t('help')}"><a href="${link('/infos/livraison')}">${t('ship')}</a><a href="${link('/infos/cgv')}">${t('cgv')}</a><a href="${link('/infos/mentions')}">${t('notice')}</a><a href="${link('/infos/donnees')}">${t('privacy')}</a><a class="withdraw" href="${link('/retractation')}">${t('withdraw')}</a></nav>
<p>${data.settings.contact_email && html`<a href="mailto:${data.settings.contact_email}">${data.settings.contact_email}</a>`}<br>${data.settings.phone}</p></div></footer>
<dialog id="drawer" aria-label="${t('cart')}"></dialog>`;
}

async function drawCart() {
  const box = document.getElementById('drawer');
  if (!box) return;
  const c = cart.read(await catalogue());
  document.getElementById('cart-count').textContent = c.count || '';
  const focus = document.activeElement?.dataset?.key, scrolled = box.querySelector('.lines')?.scrollTop || 0;
  box.innerHTML = html`<div class="drawer"><div class="bar"><h2 id="cart-title">${t('cart')}</h2><button data-close>${t('close')}</button></div>
${c.items.length ? html`<ul class="lines" tabindex="-1">${c.items.map(({ p, v, qty, max }) => html`<li><div class="pic">${shop.picture(p)}</div><div><a href="${link(`/article/${p.slug}`)}">${tr(p, 'name')}</a>
<p>${t('size')} ${v.size}<br>${t(p.delivery)}, ${shop.delay(p)}</p>
<div class="stepper"><button data-key="less-${v.id}" data-set="${v.id}" data-qty="${qty - 1}" aria-label="${t('less')}">−</button><span aria-label="${t('qty')}">${qty}</span><button data-key="plus-${v.id}" data-set="${v.id}" data-qty="${qty + 1}" aria-label="${t('plus')}"${qty >= max ? html` disabled` : ''}>+</button></div></div>
<strong>${euros(p.price_cents * qty)}</strong></li>`)}</ul>
<div class="sum">${c.mixed && html`<p class="hint">${t('mixed')}</p>`}<p class="row"><span>${t('subtotal')}</span><strong>${euros(c.subtotal)}</strong></p><a class="btn wide" href="${link('/commande')}">${t('checkout')}</a></div>`
    : html`<p>${t('cartEmpty')}</p><a class="btn" href="${link('/boutique')}">${t('browse')}</a>`}</div>`;
  box.querySelector('.lines')?.scrollTo(0, scrolled);
  if (box.open && focus) (box.querySelector(`[data-key="${focus}"]:not(:disabled)`) || box.querySelector('[data-close]')).focus();
}

async function render({ scroll = 0, animate = true } = {}) {
  const turn = ++current;
  if (location.pathname.startsWith('/admin')) {
    frame = '';
    document.documentElement.lang = i18n.lang = 'fr';
    return (await import('./pages/admin.js')).start(app, () => turn === current);
  }
  const [, en, rest] = location.pathname.match(/^(\/en(?=\/|$))?(.*)$/);
  i18n.lang = en ? 'en' : 'fr';
  const path = rest.replace(/\/+$/, '') || '/';
  let view, data;
  try {
    data = await catalogue();
    const [match, page] = routes.map(([re, p]) => [path.match(re), p]).find(([m]) => m) || [[], lost];
    view = await page({ data, arg: match[1], query: new URLSearchParams(location.search), go, refresh: render }) || lost();
  } catch (e) {
    console.error(e);
    if (turn !== current) return;
    frame = '';
    app.innerHTML = html`<main class="wrap page"><h1>Allant</h1><p>${problem(e)}</p><button class="btn" data-retry>${t('retry')}</button></main>`;
    return;
  }
  if (turn !== current) return;
  const swap = () => {
    document.documentElement.lang = i18n.lang;
    document.title = view.title ? `${view.title} · Allant` : 'Allant';
    const key = i18n.lang + data.settings.contact_email;
    if (frame !== key || !document.getElementById('main')) { app.innerHTML = layout(data, path); frame = key; }
    else document.querySelector('.tools a').href = (en ? '' : '/en') + (path === '/' && !en ? '' : path) + location.search;
    document.getElementById('drawer').close();
    const main = document.getElementById('main');
    main.innerHTML = view.body;
    for (const a of document.querySelectorAll('.top nav a')) a.toggleAttribute('aria-current', a.getAttribute('href') === location.pathname + location.search);
    drawCart();
    view.mount?.(main);
    window.scrollTo({ top: scroll, behavior: 'instant' });
  };
  if (animate && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) await document.startViewTransition(swap).updateCallbackDone;
  else swap();
  if (animate) document.getElementById('main').focus({ preventScroll: true });
}

export function go(url, { replace = false, keep = false } = {}) {
  history.replaceState({ y: scrollY }, '');
  history[replace ? 'replaceState' : 'pushState']({ y: 0 }, '', url);
  return render({ scroll: keep ? scrollY : 0 });
}

history.scrollRestoration = 'manual';
addEventListener('popstate', e => render({ scroll: e.state?.y || 0 }));
addEventListener('cart', drawCart);
document.addEventListener('click', e => {
  const el = e.target.closest('a, button');
  if (e.target.id === 'drawer') return e.target.close(); // clic hors du panneau
  if (!el) return;
  if (el.dataset.set) return cart.set(Number(el.dataset.set), Number(el.dataset.qty));
  if ('cart' in el.dataset) return document.getElementById('drawer').showModal();
  if ('close' in el.dataset) return el.closest('dialog').close();
  if ('retry' in el.dataset) return render();
  if (el.tagName !== 'A' || el.origin !== location.origin || el.target || el.hasAttribute('download') || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (el.hash && el.pathname === location.pathname) return;
  e.preventDefault();
  // La photo cliquée se prolonge dans la fiche produit.
  document.querySelectorAll('.morph').forEach(x => x.classList.remove('morph'));
  if (el.classList.contains('card')) el.querySelector('.pic').classList.add('morph');
  go(el.href);
});
document.querySelector('.curtain').addEventListener('animationend', e => { if (e.target === e.currentTarget) document.documentElement.classList.remove('intro'); });
render({ animate: false });
