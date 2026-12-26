import { html } from '../html.js';
import { i18n, t, tr, link, euros, problem } from '../i18n.js';
import { api, catalogue, forget } from '../api/index.js';
import { cart } from '../cart.js';

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;
const PHONE = String.raw`\+?[\d\s\(\)\.\-]{8,}`; // hors du gabarit html, qui retirerait les barres obliques
const field = (key, attrs, cls = '') => html`<label class="${cls}">${t(key)}<input name="${key}" ${attrs}></label>`;
const trap = html`<div class="trap" aria-hidden="true"><label>Site web<input name="website" tabindex="-1" autocomplete="off"></label></div><div class="captcha"></div>`;

let script;
async function captcha(root) {
  if (!SITE_KEY) return null;
  script ||= new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.onload = ok; s.onerror = () => { script = null; ko(); };
    document.head.append(s);
  });
  await script;
  return window.turnstile.render(root.querySelector('.captcha'), { sitekey: SITE_KEY, language: i18n.lang });
}
/** Envoi commun : bouton bloqué pendant l'envoi, erreur annoncée, contrôle anti-robot renouvelé. */
function wire(root, send) {
  const form = root.querySelector('form'), error = form.querySelector('.error'), button = form.querySelector('.btn'), label = button.textContent;
  let widget = null;
  captcha(root).then(id => { widget = id; }, () => { error.textContent = t('e_captcha'); });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    button.disabled = true; button.textContent = t('sending'); error.textContent = '';
    try { await send({ ...Object.fromEntries(new FormData(form)), captcha: widget === null ? undefined : window.turnstile.getResponse(widget) }); }
    catch (err) { error.textContent = problem(err); if (widget !== null) window.turnstile.reset(widget); }
    finally { button.disabled = false; button.textContent = label; }
  });
  return form;
}

const summary = c => html`<ul class="lines">${c.items.map(({ p, v, qty }) => html`<li><div><strong>${tr(p, 'name')}</strong><p>${t('size')} ${v.size}, × ${qty}<br>${t(p.delivery)}</p></div><span>${euros(p.price_cents * qty)}</span></li>`)}</ul>
${c.mixed && html`<p class="hint">${t('mixed')}</p>`}<p class="row"><span>${t('subtotal')}</span><span>${euros(c.subtotal)}</span></p><p class="row"><span>${t('shipping')}</span><span>${c.shipping ? euros(c.shipping) : t('free')}</span></p><p class="row total"><span>${t('total')}</span><strong>${euros(c.total)}</strong></p>`;

export function form({ data, go }) {
  if (!data.settings.shop_open) return { title: t('checkout'), body: html`<div class="wrap page"><h1>${t('checkout')}</h1><p>${t('closed')}</p><a class="btn" href="${link('/boutique')}">${t('browse')}</a></div>` };
  if (!cart.read(data).items.length) return { title: t('checkout'), body: html`<div class="wrap page"><h1>${t('checkout')}</h1><p>${t('cartEmpty')}</p><a class="btn" href="${link('/boutique')}">${t('browse')}</a></div>` };
  return { title: t('checkout'), body: html`<div class="wrap page"><h1>${t('checkout')}</h1><form class="checkout"><div class="fields"><h2>${t('details')}</h2>
${field('name', html`autocomplete="name" maxlength="120" required`)}
<div class="two">${field('email', html`type="email" autocomplete="email" maxlength="200" required`)}${field('phone', html`type="tel" autocomplete="tel" maxlength="30" pattern="${PHONE}" required`)}</div>
${field('address', html`autocomplete="address-line1" maxlength="200" required`)}${field('address2', html`autocomplete="address-line2" maxlength="200"`)}
<div class="two">${field('zip', html`autocomplete="postal-code" inputmode="numeric" pattern="(?!9[78])[0-9]{5}" maxlength="5" title="${t('metro')}" required`)}${field('city', html`autocomplete="address-level2" maxlength="100" required`)}</div>
<p class="hint">${t('metro')}</p><label>${t('note')}<textarea name="note" rows="3" maxlength="1000"></textarea></label>
<h2>${t('payTitle')}</h2><p>${t('payNote')}</p></div>
<aside><h2>${t('cart')}</h2><div class="summary"></div>${trap}
<label class="check"><input type="checkbox" required><span>${t('accept')} <a href="${link('/infos/cgv')}" target="_blank">${t('terms')}</a></span></label>
<p class="error" role="alert"></p><button class="btn wide">${t('order')}</button></aside></form></div>`,
    mount(root) {
      // Une clé par affichage du formulaire : renvoyer la même commande n'en crée pas une seconde.
      let key = crypto.randomUUID(), shown;
      const draw = async () => {
        const c = cart.read(await catalogue()), box = root.querySelector('.summary');
        if (!box?.isConnected) return removeEventListener('cart', draw);
        if (!c.items.length) return go(link('/commande'), { replace: true });
        if (shown && shown.total !== c.total) key = crypto.randomUUID();
        shown = c; box.innerHTML = summary(c);
      };
      addEventListener('cart', draw); draw();
      wire(root, async values => {
        try {
          const r = await api.createOrder({ ...values, client_key: key, lang: i18n.lang, expected_total_cents: shown.total, items: shown.items.map(i => ({ variant_id: i.v.id, qty: i.qty })) });
          removeEventListener('cart', draw);
          try { sessionStorage.setItem('last-order', JSON.stringify(r)); } catch { /* stockage bloqué */ }
          forget(); cart.clear();
          await go(link('/merci'), { replace: true });
        } catch (e) {
          // Refus de la base : rien n'a été enregistré, on relit prix et stock avant de réessayer.
          if (['out_of_stock', 'price_changed', 'unavailable', 'shop_closed'].includes(e.code)) { await catalogue(true); await draw(); }
          throw e;
        }
      });
    } };
}

export function thanks({ data: { settings } }) {
  let o; try { o = JSON.parse(sessionStorage.getItem('last-order')); } catch { /* rien */ }
  if (!o) return null;
  return { title: t('number', { n: o.number }), body: html`<div class="wrap page narrow"><h1>${t('thanks')}</h1><p class="big">${t('number', { n: o.number })}, ${euros(o.total_cents)}</p><p>${t('keep')}</p>
<h2>${t('howPay')}</h2><p class="text">${tr(settings, 'payment')}</p><a class="btn" href="${link('/')}">${t('home')}</a></div>` };
}

export const withdrawal = () => ({ title: t('withdrawTitle'), body: html`<div class="wrap page narrow"><h1>${t('withdrawTitle')}</h1><p>${t('withdrawText')}</p><form class="fields">
${field('name', html`autocomplete="name" maxlength="120" required`)}${field('email', html`type="email" autocomplete="email" maxlength="200" required`)}
<label>${t('orderNumber')}<input name="number" placeholder="AL-1A2B3C4D" maxlength="20" required></label><label>${t('which')}<textarea name="message" rows="3" maxlength="1000"></textarea></label>
${trap}<p class="error" role="alert"></p><button class="btn">${t('confirmWithdraw')}</button></form></div>`,
  mount: root => { const f = wire(root, async values => {
    const r = await api.withdraw(values);
    const d = new Date(r.at).toLocaleString(i18n.lang === 'en' ? 'en-GB' : 'fr-FR', { dateStyle: 'long', timeStyle: 'short' });
    f.outerHTML = html`<div role="status"><p class="big">${t('withdrawn', { n: r.number, d })}</p><p>${t(r.mailed ? 'mailed' : 'notMailed')}</p></div>`;
  }); } });
