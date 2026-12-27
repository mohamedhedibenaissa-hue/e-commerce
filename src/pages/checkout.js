import { html } from '../html.js';
import { i18n, t, tr, link, euros, problem, count } from '../i18n.js';
import { api, catalogue, forget, DEMO } from '../api/index.js';
import { cart } from '../cart.js';
import { selecting, selectionUrl, countries } from '../selection.js';
import { picture, delay } from './shop.js';

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;
const PHONE = String.raw`\+?[\d\s\(\)\.\-]{8,}`; // hors du gabarit html, qui retirerait les barres obliques
const FR_ZIP = '(?!9[78])[0-9]{5}';
const field = (key, attrs) => html`<label>${t(key)}<input name="${key}" id="f-${key}" aria-describedby="e-${key}" ${attrs}><small class="wrong" id="e-${key}"></small></label>`;
const why = i => i.validity.valid ? '' : i.validity.valueMissing ? t(i.type === 'checkbox' ? 'acceptFirst' : 'required') : t({ email: 'badEmail', phone: 'badPhone', zip: 'badZip' }[i.name] || 'e_invalid');
/** Erreurs écrites sous chaque champ, dans la langue du site : à la sortie du champ, puis à l'envoi. */
function explainFields(form) {
  const show = i => { const box = i.parentElement.querySelector('.wrong'); if (box) { box.textContent = why(i); i.setAttribute('aria-invalid', !i.validity.valid); } return box; };
  form.addEventListener('change', e => show(e.target));
  form.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') show(e.target); });
  form.addEventListener('invalid', e => { if (!show(e.target)) return; e.preventDefault(); if (form.querySelector(':invalid:not(fieldset)') === e.target) e.target.focus(); }, true);
}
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
  explainFields(form);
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

// Le délai de la livraison rapide n'est annoncé que pour la France.
const summary = (c, country = 'FR') => html`<ul class="lines">${c.items.map(({ p, v, qty }) => html`<li><div class="pic">${picture(p)}</div><div><strong>${tr(p, 'name')}</strong><p>${t('size')} ${v.size}, × ${qty}</p><p class="when ${p.delivery}">${country !== 'FR' && p.delivery === 'express' ? t('express') : delay(p)}</p></div><span>${euros(p.price_cents * qty)}</span></li>`)}</ul>
${c.mixed && html`<p class="hint">${t('mixed')}</p>`}<p class="row"><span>${t('subtotal')}</span><span>${euros(c.subtotal)}</span></p><p class="row"><span>${t('shipping')}</span><span>${c.shipping ? euros(c.shipping) : t('free')}</span></p><p class="row total"><span>${t('total')}</span><strong>${euros(c.total)}</strong></p>`;

export function form({ data, go }) {
  const picked = cart.read(data);
  const email = field('email', html`type="email" autocomplete="email" maxlength="200" required`), phone = field('phone', html`type="tel" autocomplete="tel" maxlength="30" pattern="${PHONE}" required`);
  const street = html`${field('address', html`autocomplete="address-line1" maxlength="200" required`)}${field('address2', html`autocomplete="address-line2" maxlength="200"`)}
<div class="two">${field('zip', html`autocomplete="postal-code" inputmode="numeric" pattern="${FR_ZIP}" maxlength="5" title="${t('metro')}" required`)}${field('city', html`autocomplete="address-level2" maxlength="100" required`)}</div>`;
  const note = html`<label>${t('note')}<textarea name="note" rows="3" maxlength="1000"></textarea></label>`;
  if (selecting(data.settings) && picked.items.length) return { title: t('pick'), body: html`<form class="checkout"><div class="fields"><h1>${t('pick')}</h1><a class="recap-link" href="#recap"></a><h2>${t('you')}</h2>
<div class="two">${field('first', html`autocomplete="given-name" maxlength="60" required`)}${field('last', html`autocomplete="family-name" maxlength="60" required`)}</div>
<div class="two">${email}${phone}</div>
<h2>${t('pickWhere')}</h2><p class="hint">${t('pickZone')}</p>
<label>${t('country')}<select name="country" autocomplete="country">${countries().map(([code, name]) => html`<option value="${code}">${name}</option>`)}</select></label>
${street}${field('relay', html`maxlength="200"`)}${note}</div>
<aside id="recap"><h2>${t('pickRecap')}</h2><div class="summary"></div><button class="btn wide">${t('pickSend')}</button><p class="hint">${t('pickPrivacy')} <a href="${link('/infos/donnees')}">${t('privacy')}</a></p></aside></form>`,
    mount(root) {
      const f = root.querySelector('form'), box = root.querySelector('.summary');
      let shown = picked, settings = data.settings;
      explainFields(f);
      const draw = async () => {
        const now = await catalogue(), c = cart.read(now, f.country.value);
        if (!box.isConnected) return removeEventListener('cart', draw);
        if (!c.items.length) return go(link('/commande'), { replace: true });
        shown = c; settings = now.settings; box.innerHTML = summary(c, f.country.value);
        root.querySelector('.recap-link').textContent = t('recapLink', { n: count(c.count), p: euros(c.total) });
      };
      // Hors de France, les codes postaux n'ont ni la même longueur ni toujours que des chiffres.
      const adapt = () => {
        const fr = f.country.value === 'FR';
        f.zip.maxLength = fr ? 5 : 12; f.zip.inputMode = fr ? 'numeric' : 'text';
        if (fr) { f.zip.pattern = FR_ZIP; f.zip.title = t('metro'); } else { f.zip.removeAttribute('pattern'); f.zip.removeAttribute('title'); }
        if (f.zip.value) f.zip.dispatchEvent(new Event('change', { bubbles: true }));
      };
      f.country.addEventListener('change', () => { adapt(); draw(); });
      addEventListener('cart', draw); adapt(); draw();
      // Rien n'est enregistré : les coordonnées ne vont que dans le message. Le panier reste, au cas où le message n'est pas envoyé.
      f.addEventListener('submit', e => {
        e.preventDefault();
        const url = selectionUrl(shown, settings, Object.fromEntries(new FormData(f))), tab = window.open(url, '_blank');
        if (tab) tab.opener = null; else location.assign(url);
      });
    } };
  if (!data.settings.shop_open && !selecting(data.settings)) return { title: t('checkout'), body: html`<div class="wrap page empty"><h1>${t('checkout')}</h1><p>${t('closed')}</p><a class="btn" href="${link('/boutique')}">${t('browse')}</a></div>` };
  const empty = t(selecting(data.settings) ? 'pick' : 'checkout');
  if (!picked.items.length) return { title: empty, body: html`<div class="wrap page empty"><h1>${empty}</h1><p>${t('cartEmpty')}</p><a class="btn" href="${link('/boutique')}">${t('browse')}</a></div>` };
  return { title: t('checkout'), body: html`<form class="checkout"><div class="fields"><h1>${t('checkout')}</h1><a class="recap-link" href="#recap"></a><h2>${t('you')}</h2>
${field('name', html`autocomplete="name" maxlength="120" required`)}
<div class="two">${email}${phone}</div>
<h2>${t('where')}</h2><p class="hint">${t('metro')}</p>
${street}
${note}
<h2>${t('payTitle')}</h2><p>${t(data.settings.whatsapp ? 'waNote' : 'payNote')}</p></div>
<aside id="recap"><h2>${t('recap')}</h2><div class="summary"></div>${trap}
<label class="check"><input type="checkbox" aria-describedby="e-accept" required><span>${t('accept')} <a href="${link('/infos/cgv')}" target="_blank">${t('terms')}</a><small class="wrong" id="e-accept"></small></span></label>
<p class="error" role="alert"></p><button class="btn wide">${t('order')}</button></aside></form>`,
    mount(root) {
      // Une clé par affichage du formulaire : renvoyer la même commande n'en crée pas une seconde.
      let key = crypto.randomUUID(), shown;
      const draw = async () => {
        const c = cart.read(await catalogue()), box = root.querySelector('.summary');
        if (!box?.isConnected) return removeEventListener('cart', draw);
        if (!c.items.length) return go(link('/commande'), { replace: true });
        if (shown && shown.total !== c.total) key = crypto.randomUUID();
        shown = c; box.innerHTML = summary(c);
        root.querySelector('.recap-link').textContent = t('recapLink', { n: count(c.count), p: euros(c.total) });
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
  const wa = settings.whatsapp && `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(t('waMessage', { n: o.number, p: euros(o.total_cents) }))}`;
  return { title: t('number', { n: o.number }), tone: 'on_order', body: html`<div class="thanks"><div class="wrap"><h1>${t('thanks')}</h1><p class="ticket">${o.number}</p><p>${t('keep')}</p>${wa ? html`<a class="btn" href="${wa}">${t('waOpen')}</a>` : html`<button data-copy>${t('copy')}</button>`}</div></div>
<section class="wrap how"><ol${wa && html` class="four-steps"`}>${wa && html`<li><h3>${t('waTitle')}</h3><p>${t('waText')}</p></li>`}<li><h3>${t('howPay')}</h3><p class="big">${t('amount', { p: euros(o.total_cents) })}</p><p class="text">${tr(settings, 'payment')}</p></li><li><h3>${t('after')}</h3><p>${t('afterText')}</p></li><li><h3>${t('how3')}</h3><p>${t('how3Text')}</p></li></ol><p><a href="${link('/')}">${t('home')}</a></p></section>`,
    mount(root) {
      // WhatsApp s'ouvre seul une fois par commande ; au retour, cette page garde le bouton et les instructions.
      if (wa && !o.opened && !DEMO) {
        try { sessionStorage.setItem('last-order', JSON.stringify({ ...o, opened: true })); location.assign(wa); } catch { /* stockage bloqué : le bouton suffit */ }
      }
      root.querySelector('[data-copy]')?.addEventListener('click', async e => {
        try { await navigator.clipboard.writeText(o.number); e.target.textContent = t('copied'); } catch { getSelection().selectAllChildren(root.querySelector('.ticket')); }
      });
    } };
}

export const withdrawal = () => ({ title: t('withdrawTitle'), body: html`<div class="wrap page narrow"><h1>${t('withdrawTitle')}</h1><p>${t('withdrawText')}</p><form class="fields">
${field('name', html`autocomplete="name" maxlength="120" required`)}${field('email', html`type="email" autocomplete="email" maxlength="200" required`)}
<label>${t('orderNumber')}<input name="number" placeholder="TT-1A2B3C4D" maxlength="20" required></label><label>${t('which')}<textarea name="message" rows="3" maxlength="1000"></textarea></label>
${trap}<p class="error" role="alert"></p><button class="btn">${t('confirmWithdraw')}</button></form></div>`,
  mount: root => { const f = wire(root, async values => {
    const r = await api.withdraw(values);
    const d = new Date(r.at).toLocaleString(i18n.lang === 'en' ? 'en-GB' : 'fr-FR', { dateStyle: 'long', timeStyle: 'short' });
    f.outerHTML = html`<div role="status"><p class="big">${t('withdrawn', { n: r.number, d })}</p><p>${t(r.mailed ? 'mailed' : 'notMailed')}</p></div>`;
  }); } });
