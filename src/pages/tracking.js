import { html } from '../html.js';
import { i18n, t } from '../i18n.js';

/** Numéro tel que les transporteurs l'attendent, sans espaces et en majuscules. Vide s'il n'est pas valable. */
export const parcel = text => { const n = text.replace(/\s+/g, '').toUpperCase(); return /^(?=.*\d)[A-Z\d-]{5,50}$/.test(n) ? n : ''; };
/** 17TRACK reconnaît le transporteur (fc=0). Seul un cadre isolé est chargé, jamais leur script : il partagerait la page avec l'admin. */
export const frameUrl = (n, height) => `https://extcall.17track.net/${i18n.lang}/track#apitype=1&uheight=${height}&nums=${n}&fc=0`;
export const pageUrl = n => `https://t.17track.net/${i18n.lang}#nums=${n}`;

const HEIGHT = 560;

export const tracking = () => ({ title: t('track'), body: html`<section class="track"><div class="wrap"><h1>${t('trackTitle')}</h1><p>${t('trackText')}</p>
<form novalidate><label for="parcel">${t('trackNumber')}</label><div><input id="parcel" name="parcel" maxlength="80" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="search" aria-describedby="parcel-error"><button class="btn">${t('trackGo')}</button></div>
<p class="wrong" id="parcel-error" role="alert"></p><p class="hint">${t('trackPrivacy')}</p></form></div></section>
<section class="wrap found" aria-live="polite" hidden></section>`,
  mount(root) {
    const form = root.querySelector('form'), input = form.parcel, error = root.querySelector('.wrong'), found = root.querySelector('.found');
    const explain = message => { error.textContent = message; input.setAttribute('aria-invalid', !!message); };
    input.addEventListener('input', () => explain(''));
    form.addEventListener('submit', e => {
      e.preventDefault();
      const n = parcel(input.value);
      explain(n ? '' : t(input.value.trim() ? 'trackBad' : 'required'));
      if (!n) return input.focus();
      input.value = n;
      input.blur(); // referme le clavier du téléphone, qui cacherait le résultat
      found.innerHTML = html`<h2>${t('trackFor', { n })}</h2><p>${t('trackElse')} <a href="${pageUrl(n)}" target="_blank" rel="noopener">${t('trackOpen')}</a></p>
<iframe src="${frameUrl(n, HEIGHT)}" height="${HEIGHT}" title="${t('trackFor', { n })}"></iframe>`;
      found.hidden = false;
      found.scrollIntoView({ block: 'start' });
    });
  } });
