import { FAMILIES, AUDIENCES } from './db.js';
import { bottle } from './bottle.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const options = (values, current) => values.map(([v, l]) =>
  `<option value="${esc(v)}"${v === (current || '') ? ' selected' : ''}>${esc(l)}</option>`).join('');
const same = values => values.map(v => [v, v]);
const plural = n => `${n} produit${n > 1 ? 's' : ''}`;
const picture = (p, lazy = true) => p.images[0]
  ? `<img src="/uploads/${esc(p.images[0].file)}" alt="${esc(p.name)}"${lazy ? ' loading="lazy"' : ''}>` : bottle(p);

const html = (title, body, s) => `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(s.tagline)}">
<link rel="icon" href="/icon.svg"><link rel="stylesheet" href="/style.css"><script src="/app.js" defer></script></head>
<body>${body}</body></html>`;

export function layout({ s, collections, title, body, path = '', q = '' }) {
  const link = (href, label) => `<a href="${href}"${href === path ? ' aria-current="page"' : ''}>${esc(label)}</a>`;
  const nav = link('/collections/tous', 'Tout voir') + collections.map(c => link(`/collections/${c.slug}`, c.name)).join('');
  return html(title ? `${title} · ${s.name}` : s.name, `
<a class="skip" href="#contenu">Aller au contenu</a>
<header class="top"><div class="wrap">
  <a class="logo" href="/">${esc(s.name)}</a>
  <nav aria-label="Collections">${nav}</nav>
  <form class="search" action="/collections/tous" role="search">
    <input type="search" name="q" value="${esc(q)}" placeholder="Nom, marque, note" aria-label="Rechercher un parfum"><button>Rechercher</button>
  </form>
</div></header>
<main id="contenu">${body}</main>
<footer><div class="wrap">
  <div><strong class="logo">${esc(s.name)}</strong><p>${esc(s.tagline)}</p></div>
  <div><h2>Collections</h2>${nav}</div>
  <div><h2>Informations</h2><p>Ce site présente nos produits. Il n’y a pas de vente en ligne.</p>${s.contact ? `<p class="lines">${esc(s.contact)}</p>` : ''}</div>
</div></footer>`, s);
}

const card = p => `<li><a class="card" href="/produits/${p.slug}">
<div class="pic">${picture(p)}</div><h3>${esc(p.name)}</h3>
<p>${[p.brand, p.volume].filter(Boolean).map(esc).join(', ')}</p>${p.price ? `<p class="price">${esc(p.price)}</p>` : ''}</a></li>`;
const grid = items => `<ul class="grid">${items.map(card).join('')}</ul>`;

export const home = ({ s, collections, latest }) => `
<section class="hero"><div class="wrap"><h1>${esc(s.tagline)}</h1>
<a class="btn" href="/collections/tous">Voir les parfums</a></div>
<div class="shelf" aria-hidden="true">${latest.slice(0, 4).map(p => picture(p, false)).join('')}</div></section>
<section class="wrap"><h2>Par collection</h2><ul class="tiles">${collections.map(c =>
  `<li><a href="/collections/${c.slug}"><h3>${esc(c.name)}</h3><p>${esc(c.description)}</p><span>${plural(c.total)}</span></a></li>`).join('')}</ul></section>
<section class="wrap"><h2>Derniers ajouts</h2>${latest.length ? grid(latest) : '<p>Aucun produit pour le moment.</p>'}</section>`;

export function pager(path, params, page, pages) {
  if (pages < 2) return '';
  const url = n => {
    const u = new URLSearchParams(Object.entries(params).filter(([, v]) => v));
    if (n > 1) u.set('page', n);
    return esc(path + (u.size ? '?' + u : ''));
  };
  let out = '', last = 0;
  for (let n = 1; n <= pages; n++) {
    if (n !== 1 && n !== pages && Math.abs(n - page) > 1) continue;
    if (n - last > 1) out += '<span>…</span>';
    out += n === page ? `<a href="${url(n)}" aria-current="page">${n}</a>` : `<a href="${url(n)}">${n}</a>`;
    last = n;
  }
  return `<nav class="pager" aria-label="Pages">${page > 1 ? `<a rel="prev" href="${url(page - 1)}">Précédent</a>` : ''}${out}${page < pages ? `<a rel="next" href="${url(page + 1)}">Suivant</a>` : ''}</nav>`;
}

export const collectionPage = ({ c, path, params, r }) => `<div class="wrap">
<div class="head"><h1>${esc(c.name)}</h1><p>${esc(c.description)}</p></div>
<form class="filters" action="${path}" data-auto>
  ${params.q ? `<input type="hidden" name="q" value="${esc(params.q)}">` : ''}
  <label>Famille <select name="family">${options([['', 'Toutes'], ...same(FAMILIES)], params.family)}</select></label>
  <label>Pour <select name="audience">${options([['', 'Tous'], ...same(AUDIENCES)], params.audience)}</select></label>
  <label>Trier par <select name="sort">${options([['', 'Plus récents'], ['az', 'Nom, A à Z'], ['za', 'Nom, Z à A']], params.sort)}</select></label>
  <button>Appliquer</button><span class="count">${plural(r.total)}${params.q ? ` pour « ${esc(params.q)} »` : ''}</span>
</form>
${r.items.length ? grid(r.items) : `<p class="empty">Aucun produit ne correspond. <a href="${path}">Effacer les filtres</a></p>`}
${pager(path, params, r.page, r.pages)}</div>`;

export const productPage = ({ p, collections, related }) => `<div class="wrap">
<p class="crumbs"><a href="/">Accueil</a>${collections[0] ? ` / <a href="/collections/${collections[0].slug}">${esc(collections[0].name)}</a>` : ''}</p>
<article class="product"><div><div class="pic" id="main-pic">${picture(p, false)}</div>
${p.images.length > 1 ? `<div class="thumbs">${p.images.map((i, n) => `<a href="/uploads/${esc(i.file)}"><img src="/uploads/${esc(i.file)}" alt="Photo ${n + 1}"></a>`).join('')}</div>` : ''}</div>
<div><h1>${esc(p.name)}</h1><p class="brand">${esc(p.brand)}</p>${p.price ? `<p class="price">${esc(p.price)}</p>` : ''}
<p class="lines">${esc(p.description)}</p>
<dl>${[['Notes', p.notes], ['Famille', p.family], ['Pour', p.audience], ['Contenance', p.volume]].filter(x => x[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div></article>
${related.length ? `<section><h2>Dans la même famille</h2>${grid(related)}</section>` : ''}</div>`;

export const message = (title, text) => `<div class="wrap head"><h1>${esc(title)}</h1><p>${esc(text)}</p><a class="btn" href="/">Retour à l’accueil</a></div>`;

/* ---------- Espace admin ---------- */
const field = (label, name, value = '', attrs = '') =>
  `<label>${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
const area = (label, name, value = '', rows = 4) =>
  `<label>${label}<textarea name="${name}" rows="${rows}" maxlength="5000">${esc(value)}</textarea></label>`;
const alert = e => e ? `<p class="error" role="alert">${esc(e)}</p>` : '';

export const login = ({ s, error }) => html(`Connexion · ${s.name}`, `<main class="login"><form method="post" class="form">
<h1>Espace admin</h1>${alert(error)}
${field('Mot de passe', 'password', '', 'type="password" autocomplete="current-password" required autofocus')}
<button class="btn">Se connecter</button><a href="/">Retour au site</a></form></main>`, s);

export const admin = ({ s, title, body, ok, error }) => html(`${title} · Admin`, `
<header class="top admin"><div class="wrap"><a class="logo" href="/admin">Admin</a>
<nav aria-label="Administration"><a href="/admin">Produits</a><a href="/admin/collections">Collections</a><a href="/admin/reglages">Réglages</a><a href="/">Voir le site</a></nav>
<form method="post" action="/admin/logout"><button>Se déconnecter</button></form></div></header>
<main class="wrap">${ok ? '<p class="ok" role="status">Modifications enregistrées.</p>' : ''}${alert(error)}${body}</main>`, s);

export const adminProducts = ({ r, q }) => `<div class="bar"><h1>Produits</h1><a class="btn" href="/admin/produits/nouveau">Ajouter un produit</a></div>
<form class="search wide" action="/admin"><input type="search" name="q" value="${esc(q)}" aria-label="Rechercher" placeholder="Nom, marque, note"><button>Rechercher</button></form>
${r.items.length ? `<ul class="rows">${r.items.map(p => `<li><div class="mini">${picture(p)}</div>
<div><a href="/admin/produits/${p.id}"><strong>${esc(p.name)}</strong></a><p>${esc(p.brand)}${p.published ? '' : ' <em>Masqué</em>'}</p></div>
<a href="/admin/produits/${p.id}">Modifier</a></li>`).join('')}</ul>` : '<p class="empty">Aucun produit trouvé.</p>'}
${pager('/admin', { q }, r.page, r.pages)}`;

export const adminProduct = ({ p, collections, chosen }) => `<h1>${p.id ? 'Modifier le produit' : 'Ajouter un produit'}</h1>
<form method="post" enctype="multipart/form-data" class="form">
${field('Nom', 'name', p.name, 'required maxlength="150"')}
<div class="two">${field('Marque', 'brand', p.brand, 'maxlength="100"')}${field('Contenance', 'volume', p.volume, 'maxlength="60" placeholder="100 ml"')}</div>
${area('Description', 'description', p.description, 6)}
${field('Notes olfactives', 'notes', p.notes, 'maxlength="300" placeholder="citron, cèdre, musc"')}
<div class="two"><label>Famille<select name="family">${options(same(FAMILIES), p.family)}</select></label>
<label>Pour<select name="audience">${options(same(AUDIENCES), p.audience)}</select></label></div>
${field('Prix indicatif (facultatif, affiché tel quel)', 'price', p.price, 'maxlength="60"')}
<fieldset><legend>Collections</legend>${collections.map(c => `<label class="check"><input type="checkbox" name="collections" value="${c.id}"${chosen.includes(c.id) ? ' checked' : ''}> ${esc(c.name)}</label>`).join('')}</fieldset>
${p.images?.length ? `<fieldset><legend>Photos à supprimer</legend><div class="photos">${p.images.map((i, n) => `<label class="check"><img src="/uploads/${esc(i.file)}" alt="Photo ${n + 1}"><input type="checkbox" name="remove" value="${i.id}"> Supprimer</label>`).join('')}</div></fieldset>` : ''}
<label>Ajouter des photos (JPG, PNG ou WebP, 25 Mo au total)<input type="file" name="images" multiple accept="image/jpeg,image/png,image/webp"></label>
<label class="check"><input type="checkbox" name="published" value="1"${p.published ? ' checked' : ''}> Visible sur le site</label>
<button class="btn">Enregistrer</button></form>
${p.id ? `<form method="post" action="/admin/produits/${p.id}/supprimer" data-confirm="Supprimer définitivement ce produit et ses photos ?"><button class="danger">Supprimer ce produit</button></form>` : ''}`;

export const adminCollections = ({ collections }) => `<h1>Collections</h1>
${collections.map(c => `<div class="block"><form method="post" class="form"><input type="hidden" name="id" value="${c.id}">
${field('Nom', 'name', c.name, 'required maxlength="100"')}${area('Description', 'description', c.description, 2)}<button class="btn">Enregistrer</button></form>
<form method="post" action="/admin/collections/supprimer" data-confirm="Supprimer cette collection ? Ses produits seront conservés."><input type="hidden" name="id" value="${c.id}"><button class="danger">Supprimer</button></form></div>`).join('')}
<div class="block"><h2>Nouvelle collection</h2><form method="post" class="form">${field('Nom', 'name', '', 'required maxlength="100"')}${area('Description', 'description', '', 2)}<button class="btn">Créer</button></form></div>`;

export const adminSettings = ({ s }) => `<h1>Réglages</h1>
<div class="block"><form method="post" class="form">${field('Nom du site', 'name', s.name, 'required maxlength="60"')}
${field('Phrase d’accueil', 'tagline', s.tagline, 'required maxlength="160"')}${area('Contact, affiché en bas de page (facultatif)', 'contact', s.contact, 3)}
<button class="btn">Enregistrer</button></form></div>
<div class="block"><h2>Mot de passe</h2><form method="post" action="/admin/mot-de-passe" class="form">
${field('Mot de passe actuel', 'current', '', 'type="password" autocomplete="current-password" required')}
${field('Nouveau mot de passe (12 caractères minimum)', 'next', '', 'type="password" autocomplete="new-password" minlength="12" required')}
<button class="btn">Changer le mot de passe</button></form></div>`;
