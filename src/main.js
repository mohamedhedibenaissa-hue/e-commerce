import { html } from './html.js';
import { i18n, t, tr, link, euros, problem } from './i18n.js';
import { api, catalogue, DEMO, NO_BASE } from './api/index.js';
import { cart } from './cart.js';
import { selecting, showcase, lead } from './selection.js';
import * as shop from './pages/shop.js';
import * as checkout from './pages/checkout.js';
import { legal } from './pages/legal.js';
import { tracking } from './pages/tracking.js';
import * as marques from './pages/marques.js';

const app = document.getElementById('app');
const logo = html`<span class="logo" role="img" aria-label="Twotwo"><b>Two</b><i>two</i></span>`;
let current = 0, frame = '';

const routes = [
  [/^\/$/, shop.home], [/^\/boutique$/, shop.list], [/^\/article\/([a-z0-9-]+)$/, shop.product],
  [/^\/commande$/, checkout.form], [/^\/merci$/, checkout.thanks], [/^\/retractation$/, checkout.withdrawal], [/^\/infos\/([a-z]+)$/, legal], [/^\/suivi$/, tracking],
  [/^\/marques$/, marques.index], [/^\/marques\/([a-z0-9-]+)$/, marques.brand], [/^\/marques\/([a-z0-9-]+\/[a-z0-9-]+)$/, marques.model],
];
const lost = () => ({ title: t('lost'), body: html`<div class="wrap page empty"><h1>${t('lost')}</h1><p>${t('lostText')}</p><a class="btn" href="${link('/')}">${t('home')}</a></div>` });

function layout(data, path) {
  const vitrine = showcase(data.settings), other = i18n.lang === 'en' ? 'fr' : 'en';
  const swap = (other === 'en' ? '/en' : '') + (path === '/' && other === 'en' ? '' : path) + location.search;
  return html`<a class="skip" href="#main">${t('skip')}</a>
${DEMO && html`<p class="demo">${t('demo')} <a href="/admin">Admin</a></p>`}
<header class="top"><a class="brand" href="${link('/')}">${logo}</a>
<nav aria-label="${t('menu')}">${data.categories.map(c => html`<a href="${link('/boutique')}?categorie=${c.slug}">${tr(c, 'name')}</a>`)}<a href="${link('/marques')}">${t('brands')}</a><a href="${link('/suivi')}">${t('trackMenu')}</a></nav>
<div class="tools"><a href="${swap}" lang="${other}" hreflang="${other}" aria-label="${other === 'en' ? 'English' : 'Français'}"><span class="long">${other === 'en' ? 'English' : 'Français'}</span><span class="short">${other.toUpperCase()}</span></a><button class="cart-btn" data-cart>${t('cart')} <b id="cart-count"></b></button></div></header>
<main id="main" tabindex="-1"></main>
<footer><div class="wrap"><p class="big">${t('footer')}</p>
<nav aria-label="${t('help')}"><a href="${link('/suivi')}">${t('track')}</a><a href="${link('/infos/livraison')}">${t(vitrine ? 'shipping' : 'ship')}</a><a href="${link('/infos/cgv')}">${t(vitrine ? 'siteTerms' : 'cgv')}</a><a href="${link('/infos/mentions')}">${t('notice')}</a><a href="${link('/infos/donnees')}">${t('privacy')}</a>${!vitrine && html`<a class="withdraw" href="${link('/retractation')}">${t('withdraw')}</a>`}</nav>
<p>${data.settings.contact_email && html`<a href="mailto:${data.settings.contact_email}">${data.settings.contact_email}</a>`}<br>${data.settings.phone}${vitrine && data.settings.whatsapp && html`<a href="https://wa.me/${data.settings.whatsapp}" target="_blank" rel="noopener">${t('contact')}</a>`}</p></div><a class="sign" href="${link('/')}">${logo}</a></footer>
<dialog class="sheet" id="drawer" aria-label="${t('cart')}"></dialog>`;
}

/** Barre du navigateur mobile accordée à l'écran, y compris quand on bascule d'allure. */
const paintBar = () => { document.querySelector('[name=theme-color]').content = { express: '#000000', on_order: '#dcc7a6' }[document.body.dataset.tone] || '#ffffff'; };
new MutationObserver(paintBar).observe(document.body, { attributeFilter: ['data-tone'] });

async function drawCart() {
  const box = document.getElementById('drawer');
  if (!box) return;
  const data = await catalogue(), c = cart.read(data), pick = selecting(data.settings);
  document.getElementById('cart-count').textContent = c.count || '';
  const focus = document.activeElement?.dataset?.key, scrolled = box.querySelector('.lines')?.scrollTop || 0;
  box.innerHTML = html`<div class="panel"><div class="bar"><h2 id="cart-title">${t('cart')}</h2><button data-close>${t('close')}</button></div>
${c.items.length ? html`<ul class="lines" tabindex="-1">${c.items.map(({ p, v, qty, max }) => html`<li><div class="pic">${shop.picture(p)}</div><div><a href="${link(`/article/${p.slug}`)}">${tr(p, 'name')}</a>
<p>${t('size')} ${v.size}</p><p class="when ${p.delivery}">${shop.delay(p)}</p>
<div class="stepper"><button data-key="less-${v.id}" data-set="${v.id}" data-qty="${qty - 1}" aria-label="${t('less')}">−</button><span aria-label="${t('qty')}">${qty}</span><button data-key="plus-${v.id}" data-set="${v.id}" data-qty="${qty + 1}" aria-label="${t('plus')}"${qty >= max ? html` disabled` : ''}>+</button></div></div>
<strong>${euros(p.price_cents * qty)}</strong></li>`)}</ul>
<div class="sum">${c.toFree && html`<div class="free"><p>${c.toFree.left ? t('toFree', { p: euros(c.toFree.left) }) : t('isFree')}</p><i style="--part:${c.toFree.part}%"></i></div>`}${c.mixed && html`<p class="hint">${t('mixed')}</p>`}<p class="row"><span>${t('subtotal')}</span><strong>${euros(c.subtotal)}</strong></p><a class="btn wide" href="${link('/commande')}">${t(pick ? 'pickGo' : 'checkout')}</a></div>`
    : html`<p class="big">${t('cartEmpty')}</p><div class="doors"><a class="express" href="${link('/boutique')}?delai=express">${t('express')}<small>${t('hours')}</small></a><a class="on_order" href="${link('/boutique')}?delai=on_order">${t('on_order')}<small>${t('days', lead(data.products))}</small></a></div>`}</div>`;
  box.querySelector('.lines')?.scrollTo(0, scrolled);
  if (box.open && focus) (box.querySelector(`[data-key="${focus}"]:not(:disabled)`) || box.querySelector('[data-close]')).focus();
}

async function render({ scroll = 0, animate = true } = {}) {
  const turn = ++current;
  if (location.pathname.startsWith('/admin') && !NO_BASE) {
    frame = '';
    document.body.dataset.tone = '';
    document.body.dataset.page = 'admin';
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
    app.innerHTML = html`<main class="wrap page"><h1>Twotwo</h1><p>${problem(e)}</p><button class="btn" data-retry>${t('retry')}</button></main>`;
    return;
  }
  if (turn !== current) return;
  const swap = () => {
    document.documentElement.lang = i18n.lang;
    document.title = view.title ? `${view.title} · Twotwo` : 'Twotwo';
    const key = i18n.lang + data.settings.contact_email + showcase(data.settings);
    if (frame !== key || !document.getElementById('main')) { app.innerHTML = layout(data, path); frame = key; }
    else document.querySelector('.tools a').href = (en ? '' : '/en') + (path === '/' && !en ? '' : path) + location.search;
    document.getElementById('drawer').close();
    const main = document.getElementById('main');
    main.innerHTML = view.body;
    document.body.dataset.tone = view.tone || '';
    document.body.dataset.page = path.split('/')[1] || 'home';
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
  if (e.target.tagName === 'DIALOG') return e.target.close(); // clic hors du panneau
  if (!el) return;
  if (el.dataset.set) return cart.set(Number(el.dataset.set), Number(el.dataset.qty));
  if ('cart' in el.dataset) return document.getElementById('drawer').showModal();
  if (el.dataset.open) return document.getElementById(el.dataset.open).showModal();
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
