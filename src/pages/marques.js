import { html } from '../html.js';
import { i18n, t, tr, link, euros } from '../i18n.js';
import { brands, findBrand, releases } from '../marques.js';
import { presentations } from '../presentations.js';
import { drawing } from '../dessin.js';
import { photos } from '../photos.js';

const at = (b, m) => link(`/marques/${b.slug}${m ? `/${m.slug}` : ''}`);
const number = n => String(n).replace('.', i18n.lang === 'en' ? '.' : ',');
/** « 30 décembre 2026 », ou « janvier 2027 » quand la marque n'annonce que le mois. */
export const day = out => new Intl.DateTimeFormat(i18n.lang === 'en' ? 'en-GB' : 'fr-FR', { ...(out.length > 7 && { day: 'numeric' }), month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(out.length > 7 ? out : `${out}-01`));
const photoOf = (b, m) => photos[`${b.slug}/${m.slug}`];
/** La photo du modèle quand il y en a une, sinon son dessin. */
const picture = (b, m, ref) => photoOf(b, m) ? html`<img src="/photos/${b.slug}-${m.slug}.webp" alt="${b.name} ${m.name}" width="1200" height="900" loading="lazy">` : drawing(m.shape, ref.tones);
const cover = b => b.models.find(m => photoOf(b, m)) || b.models[0];
const models = n => t(n === 1 ? 'oneModel' : 'models', { n });

const card = (b, m, ref, note) => html`<li><a class="card" href="${at(b, m)}"><div class="pic">${note ? drawing(m.shape, ref.tones) : picture(b, m, ref)}</div>
<div class="cap plain-cap"><h3>${ref.name && note ? ref.name : m.name}</h3><p>${note || t(m.refs.length === 1 ? 'oneRef' : 'refs', { n: m.refs.length })}</p></div></a></li>`;
const grid = items => html`<ul class="grid">${items}</ul>`;

export const index = () => ({ title: t('brands'), body: html`<section class="band"><h1>${t('brands')}</h1><p class="lead">${t('brandsText')}</p></section>
<nav class="cats brands" aria-label="${t('brands')}">${brands.map(b => html`<a href="${at(b)}"><h2>${b.name}</h2><span>${models(b.models.length)}</span><div class="pic">${picture(b, cover(b), cover(b).refs[0])}</div></a>`)}</nav>
<section class="more"><h2>${t('releases')}</h2>${grid(releases().map(({ brand, model, ref }) => card(brand, model, ref, day(ref.out))))}</section>` });

export function brand({ arg }) {
  const b = findBrand(arg);
  if (!b) return null;
  return { title: b.name, body: html`<section class="band"><div><p><a href="${link('/marques')}">${t('allBrands')}</a></p><h1>${b.name}</h1></div><p>${models(b.models.length)}</p></section>
${grid(b.models.map(m => card(b, m, m.refs[0])))}` };
}

export function model({ arg }) {
  const [slug, name] = arg.split('/'), b = findBrand(slug), m = b?.models.find(x => x.slug === name);
  if (!m) return null;
  const photo = photoOf(b, m), others = b.models.filter(x => x !== m).slice(0, 4);
  const row = (label, value) => value && html`<div><dt>${t(label)}</dt><dd>${value}</dd></div>`;
  return { title: `${b.name} ${m.name}`, body: html`<section class="band"><div><p><a href="${at(b)}">${b.name}</a></p><h1>${m.name}</h1></div><p class="lead">${presentations[`${slug}/${name}`][i18n.lang === 'en' ? 1 : 0]}</p></section>
<p class="specs"><strong>${t('specs')}</strong> ${tr(m, 'info')}</p>
${photo && html`<figure class="shot">${picture(b, m)}<figcaption>${t('photoBy')} <a href="${photo.page}" target="_blank" rel="noopener">${photo.by}</a>, <a href="${photo.licurl}" target="_blank" rel="noopener">${photo.lic}</a>. ${photo.real && `${t('photoShows', { n: photo.real })} `}${t('photoNote')}</figcaption></figure>`}
${m.refs.map((ref, i) => html`<article class="ref"><div class="pic${i ? '' : ' morph'}">${drawing(m.shape, ref.tones)}</div>
<div class="sheet-ref"><h2>${ref.name || m.name}</h2><dl>${row('refCode', ref.code)}${row('colorway', ref.color.split('/').join(' / '))}${row('release', ref.out ? day(ref.out) : t('noDate', { n: b.name }))}${row('officialPrice', ref.price_cents ? euros(ref.price_cents) : t('priceThere', { s: b.site }))}${row('brandSizes', ref.sizes && t('sizeRange', { a: number(ref.sizes[0]), b: number(ref.sizes[1]) }))}</dl>
<p><a href="${ref.url}" target="_blank" rel="noopener">${t('seeOfficial', { s: b.site })}</a></p></div></article>`)}
${others.length > 0 && html`<section class="more"><h2>${t('otherModels', { n: b.name })}</h2>${grid(others.map(x => card(b, x, x.refs[0])))}</section>`}` };
}
