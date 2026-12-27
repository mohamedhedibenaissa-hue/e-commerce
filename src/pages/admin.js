import { html } from '../html.js';
import { euros } from '../i18n.js';
import { api, forget } from '../api/index.js';
import { picture } from './shop.js';
import { showcase } from '../selection.js';

const STATUS = { new: 'Nouvelle', paid: 'Payée', prepared: 'Préparée', shipped: 'Expédiée', delivered: 'Livrée', cancelled: 'Annulée' };
const COUNTRY = new Intl.DisplayNames(['fr'], { type: 'region' });
const STEPS = ['new', 'paid', 'prepared', 'shipped', 'delivered'];
const ACTIONS = { paid: 'Marquer payée', prepared: 'Marquer préparée', shipped: 'Marquer expédiée', delivered: 'Marquer livrée' };
const TODO = { new: 'À encaisser', paid: 'À préparer', prepared: 'À expédier' };
const LOGO = html`<span class="logo" role="img" aria-label="Twotwo"><b>Two</b><i>two</i></span>`;
const LABELS = { legal_name: 'nom ou raison sociale', address: 'adresse', siret: 'SIRET', contact_email: 'e-mail', payment_fr: 'instructions de paiement', shipping_cents: 'frais de livraison' };
/** Demande une confirmation dans la page ; répond vrai ou faux. */
const ask = (title, text, yes) => new Promise(done => {
  const box = document.createElement('dialog');
  box.className = 'ask-box'; box.setAttribute('aria-label', title);
  box.innerHTML = html`<form method="dialog"><h2>${title}</h2><p>${text}</p><div class="actions"><button class="btn" value="yes">${yes}</button><button value="" autofocus>Garder</button></div></form>`;
  box.addEventListener('close', () => { done(box.returnValue === 'yes'); box.remove(); });
  document.body.append(box); box.showModal();
});
const when = d => new Date(d).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
const field = (label, name, value = '', attrs = '') => html`<label>${label}<input name="${name}" value="${value ?? ''}" ${attrs}></label>`;
const area = (label, name, value = '', rows = 4) => html`<label>${label}<textarea name="${name}" rows="${rows}" maxlength="5000">${value}</textarea></label>`;
const check = (label, name, on) => html`<label class="check"><input type="checkbox" name="${name}"${on ? html` checked` : ''}><span>${label}</span></label>`;
const toCents = s => { const n = Number(String(s).replace(/\s|€/g, '').replace(',', '.')); return String(s).trim() && Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null; };
/** « 06 12 34 56 78 », « +33 6… » ou « 0033 6… » donnent 33612345678 ; null si le numéro est illisible. */
const toWhatsapp = s => { const n = s.replace(/[\s.()-]/g, '').replace(/^(\+|00)/, '').replace(/^(33)?0(?=[1-9]\d{8}$)/, '33'); return n === '' || /^[1-9]\d{7,14}$/.test(n) ? n : null; };
const toPrice = c => c == null ? '' : (c / 100).toFixed(2).replace('.', ',');
const slugify = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'article';
const pill = s => html`<span class="pill ${s}">${STATUS[s]}</span>`;
const explain = e => e.known || ({ forbidden: 'Ta session a expiré. Reconnecte-toi.', invalid_transition: 'Le statut a déjà changé. Recharge la page.' })[e.code]
  || (/ready_to_open/.test(e.message) ? 'La boutique ne peut pas ouvrir : il manque des informations.' : /variants_product_id_size_key/.test(e.message) ? 'La même taille est saisie deux fois.'
    : /order_items|foreign key/.test(e.message) ? 'Cet élément est encore utilisé.' : 'L’opération a échoué. Réessaie.');
const stop = known => { throw Object.assign(new Error(known), { known }); };

// Réduite avant l'envoi : pages plus rapides et stockage gratuit préservé.
async function shrink(file) {
  let bmp;
  try { bmp = await createImageBitmap(file); } catch { stop(`« ${file.name} » n’est pas une photo lisible. Utilise un fichier JPG ou PNG.`); }
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.85));
}

export async function start(app, active) {
  document.title = 'Admin · Twotwo';
  const [, , section = '', id = ''] = location.pathname.split('/');
  // Message bref en bas d'écran, avec un retour en arrière quand l'action le permet.
  const reload = async (message, undo) => {
    await start(app, active);
    const p = message && active() && app.querySelector('.ok');
    if (!p) return;
    p.innerHTML = html`<span>${message}</span>${undo && html`<button>Annuler</button>`}`;
    p.querySelector('button')?.addEventListener('click', e => act(e.target, undo));
    setTimeout(() => { p.innerHTML = ''; }, undo ? 8000 : 4000);
  };
  const advance = async (id, from, to, number) => { await api.setStatus(id, to); forget(); await reload(`${number} : ${STATUS[to].toLowerCase()}`, async () => { await api.setStatus(id, from); forget(); await reload(`${number} : ${STATUS[from].toLowerCase()}`); }); };
  const visit = url => { history.pushState({}, '', url); dispatchEvent(new PopStateEvent('popstate')); };
  // Toute action passe ici : bouton bloqué, erreur visible.
  const act = async (el, work) => {
    const button = el.tagName === 'FORM' ? el.querySelector('.btn') : el, error = app.querySelector('.error');
    button.disabled = true; error.textContent = '';
    try { await work(); } catch (e) { console.error(e); error.textContent = explain(e); error.scrollIntoView({ block: 'center' }); } finally { button.disabled = false; }
  };
  const submit = (sel, work) => app.querySelector(sel)?.addEventListener('submit', e => { e.preventDefault(); act(e.target, () => work(new FormData(e.target), e.target)); });
  const click = (sel, work) => app.querySelectorAll(sel).forEach(b => b.addEventListener('click', () => act(b, () => work(b))));

  let logged = false;
  try { logged = await api.isAdmin(); } catch { /* affiche la connexion */ }
  if (!active()) return;
  if (!logged) {
    app.innerHTML = html`<main class="login"><form class="fields">${LOGO}<h1>Espace admin</h1>${field('E-mail', 'email', '', html`type="email" autocomplete="username" required`)}${field('Mot de passe', 'password', '', html`type="password" autocomplete="current-password" required`)}
<p class="error" role="alert"></p><button class="btn">Se connecter</button><a href="/">Retour au site</a></form></main>`;
    return submit('form', async f => {
      let ok; try { ok = await api.login(f.get('email'), f.get('password')); } catch { stop('E-mail ou mot de passe incorrect.'); }
      if (!ok) stop('Ce compte n’est pas administrateur.');
      await reload();
    });
  }
  const show = body => {
    app.innerHTML = html`<div class="desk"><header class="side">${LOGO}<nav aria-label="Administration">${[['', 'Commandes'], ['produits', 'Produits'], ['retractations', 'Rétractations'], ['reglages', 'Réglages']].map(([s, l]) =>
      html`<a href="/admin${s && `/${s}`}"${s === section || (section === 'commande' && !s) ? html` aria-current="page"` : ''}>${l}</a>`)}</nav><div class="foot"><a href="/">Voir le site</a><button data-logout>Se déconnecter</button></div></header>
<main class="admin-main"><p class="ok" role="status"></p><p class="error" role="alert"></p>${body}</main></div>`;
    click('[data-logout]', async () => { await api.logout(); await reload(); });
  };
  try {
    if (!section) await orders(); else if (section === 'commande') await order(); else if (section === 'produits') await (id ? product() : products());
    else if (section === 'retractations') await withdrawals(); else if (section === 'reglages') await settings(); else show(html`<h1>Page introuvable</h1>`);
  } catch (e) { console.error(e); if (active()) { show(html`<h1>Chargement impossible</h1>`); app.querySelector('.error').textContent = explain(e); } }

  async function orders() {
    const q = new URLSearchParams(location.search), status = STATUS[q.get('statut')] ? q.get('statut') : '', page = Math.max(0, (parseInt(q.get('page')) || 1) - 1);
    const [{ rows, total }, counts] = await Promise.all([api.orders(status, page), Promise.all(Object.keys(TODO).map(api.countOrders))]);
    if (!active()) return;
    const url = n => `/admin?${new URLSearchParams({ ...(status && { statut: status }), page: n })}`;
    const nextOf = s => STEPS[STEPS.indexOf(s) + 1];
    show(html`<h1>Commandes</h1><nav class="todo" aria-label="À faire">${Object.entries(TODO).map(([s, l], n) => html`<a href="/admin?statut=${s}"${s === status ? html` aria-current="page"` : ''}><b data-n="${counts[n]}">${counts[n]}</b><span>${l}</span></a>`)}</nav>
<nav class="tabs" aria-label="Statut">${[['', 'Toutes'], ...Object.entries(STATUS)].map(([s, l]) => html`<a href="/admin${s && `?statut=${s}`}"${s === status ? html` aria-current="page"` : ''}>${l}</a>`)}</nav>
${rows.length ? html`<ul class="rows">${rows.map(o => { const to = o.status !== 'cancelled' && nextOf(o.status); return html`<li><a class="line" href="/admin/commande/${o.id}"><strong>${o.number}</strong><span>${o.name}</span><span>${when(o.created_at)}</span><strong>${euros(o.total_cents)}</strong>${pill(o.status)}</a>${to ? html`<button class="go" data-order="${o.id}" data-from="${o.status}" data-to="${to}" data-number="${o.number}">${ACTIONS[to]}</button>` : html`<span class="go"></span>`}</li>`; })}</ul>` : html`<p>${status ? `Aucune commande « ${STATUS[status].toLowerCase()} ».` : 'Aucune commande pour le moment. Elles apparaîtront ici dès le premier achat.'}</p>`}
${total > 30 && html`<nav class="pager">${page > 0 && html`<a href="${url(page)}">Précédent</a>`}<span>${page + 1} / ${Math.ceil(total / 30)}</span>${(page + 1) * 30 < total && html`<a href="${url(page + 2)}">Suivant</a>`}</nav>`}`);
    click('[data-order]', b => advance(b.dataset.order, b.dataset.from, b.dataset.to, b.dataset.number));
  }

  async function order() {
    const o = await api.order(id);
    if (!active()) return;
    const i = STEPS.indexOf(o.status), next = i >= 0 && STEPS[i + 1], back = i > 0 && STEPS[i - 1], w = Array.isArray(o.withdrawals) ? o.withdrawals[0] : o.withdrawals;
    show(html`<p><a class="back" href="/admin">Toutes les commandes</a></p><div class="bar"><h1>${o.number}</h1><p>${pill(o.status)} ${when(o.created_at)}</p></div>
${i >= 0 && html`<ol class="steps">${STEPS.map((s, n) => html`<li class="${n <= i ? 'done' : ''}"${n === i ? html` aria-current="step"` : ''}>${STATUS[s]}</li>`)}</ol>`}
<div class="actions">${next && html`<button class="btn" data-status="${next}">${ACTIONS[next]}</button>`}${back && html`<button data-status="${back}">Revenir à « ${STATUS[back]} »</button>`}${i >= 0 && i < 3 && html`<button class="danger" data-status="cancelled">Annuler la commande</button>`}</div>
${w && html`<p class="notice"><strong>Rétractation demandée</strong> le ${when(w.created_at)}. ${w.message}</p>`}
<div class="cols"><section class="box"><h2>Articles</h2><ul class="lines">${o.order_items.map(x => html`<li><div><strong>${x.name}</strong><p>Taille ${x.size}, × ${x.qty}</p><p class="when ${x.delivery}">${x.delivery === 'express' ? 'Livraison rapide' : `Sur commande, ${x.lead_min_days} à ${x.lead_max_days} jours`}</p></div><span>${euros(x.price_cents * x.qty)}</span></li>`)}</ul>
<p class="row"><span>Livraison</span><span>${o.shipping_cents ? euros(o.shipping_cents) : 'Offerte'}</span></p><p class="row total"><span>Total</span><strong>${euros(o.total_cents)}</strong></p></section>
<div><section class="box"><h2>Client</h2><p>${o.name}<br><a href="mailto:${o.email}">${o.email}</a><br><a href="tel:${o.phone}">${o.phone}</a></p><p>${o.address}<br>${o.address2 && html`${o.address2}<br>`}${o.zip} ${o.city}, ${COUNTRY.of(o.country)}</p>${o.relay && html`<p><strong>Point relais souhaité</strong><br>${o.relay}</p>`}${o.note && html`<p class="text"><strong>Message</strong><br>${o.note}</p>`}</section>
<section class="box"><h2>Suivi</h2><ul class="log">${o.order_events.sort((a, b) => a.at.localeCompare(b.at)).map(e => html`<li>${STATUS[e.status]}, ${when(e.at)}</li>`)}</ul></section></div></div>`);
    click('[data-status]', async b => {
      const s = b.dataset.status;
      if (s === 'cancelled' && !await ask('Annuler cette commande ?', 'Le stock sera remis en vente. Cette action est définitive.', 'Annuler la commande')) return;
      if (s === next) return advance(id, o.status, s, o.number);
      await api.setStatus(id, s); forget(); await reload(`${o.number} : ${STATUS[s].toLowerCase()}`);
    });
  }

  function stockLine(p) {
    if (p.delivery === 'on_order') return html`<span class="when on_order">Sur commande</span>`;
    const n = p.variants.reduce((sum, v) => sum + v.stock, 0), empty = p.variants.filter(v => !v.stock).map(v => v.size);
    return n ? html`<span class="when express">${n} en stock${empty.length > 0 && `, épuisé en ${empty.join(', ')}`}</span>` : html`<span class="low">Épuisé</span>`;
  }
  async function products() {
    const list = await api.products();
    if (!active()) return;
    show(html`<div class="bar"><h1>Produits</h1><a class="btn" href="/admin/produits/nouveau">Ajouter un produit</a></div>${list.length ? html`<ul class="rows items">${list.map(p => html`<li><a class="line" href="/admin/produits/${p.id}"><div class="pic">${picture(p)}</div><strong>${p.name_fr}</strong><span>${euros(p.price_cents)}</span>
${stockLine(p)}${!p.published && html`<span class="pill">Masqué</span>`}</a></li>`)}</ul>` : html`<p>Aucun produit. Ajoute le premier pour remplir la boutique.</p>`}`);
  }

  async function product() {
    const [list, cats] = await Promise.all([api.products(), api.adminCategories()]);
    if (!active()) return;
    const old = list.find(x => String(x.id) === id);
    if (!old && id !== 'nouveau') return show(html`<h1>Produit introuvable</h1>`);
    const p = old || { images: [], variants: [], delivery: 'express', lead_min_days: 10, lead_max_days: 15, published: true };
    let images = p.images.map(path => ({ path })); // { path } déjà en ligne, { file } à envoyer
    const row = (v = {}) => html`<div class="variant" data-id="${v.id}" data-before="${v.stock}"><label>Taille<input class="size" value="${v.size}" maxlength="20"></label><label class="stock-col">Stock<input class="stock-in" type="number" min="0" step="1" value="${v.stock ?? 0}"></label><button type="button" data-drop>Retirer</button></div>`;
    show(html`<p><a class="back" href="/admin/produits">Tous les produits</a></p><h1>${old ? p.name_fr : 'Nouveau produit'}</h1><form class="edit"><div class="cols"><div>
<section class="box"><h2>Présentation</h2><div class="two">${field('Nom en français', 'name_fr', p.name_fr, html`required maxlength="150"`)}${field('Nom en anglais (facultatif)', 'name_en', p.name_en, html`maxlength="150"`)}</div>
<div class="two">${area('Description en français', 'description_fr', p.description_fr, 6)}${area('Description en anglais (facultatif)', 'description_en', p.description_en, 6)}</div>
<div class="two"><label>Catégorie<select name="category_id">${cats.map(c => html`<option value="${c.id}"${c.id === p.category_id ? html` selected` : ''}>${c.name_fr}</option>`)}</select></label>${field('Marque (facultatif)', 'brand', p.brand, html`maxlength="100"`)}</div></section>
<section class="box"><h2>Prix, délai et tailles</h2>${field('Prix TTC en euros', 'price', toPrice(p.price_cents), html`inputmode="decimal" required`)}
<fieldset class="chips"><legend>Délai</legend>${[['express', 'Livraison rapide, 3 à 5 jours ouvrés'], ['on_order', 'Sur commande']].map(([v, l]) => html`<label><input type="radio" name="delivery" value="${v}"${v === p.delivery ? html` checked` : ''}><span>${l}</span></label>`)}</fieldset><p class="hint mode-hint"></p>
<div class="two lead">${field('Délai minimum, en jours', 'lead_min_days', p.lead_min_days, html`type="number" min="1" required`)}${field('Délai maximum, en jours', 'lead_max_days', p.lead_max_days, html`type="number" min="1" required`)}</div>
<div><div class="variants">${(p.variants.length ? p.variants : [{}]).map(row)}</div><button type="button" data-more>Ajouter une taille</button></div></section></div>
<section class="box"><h2>Photos</h2><p class="hint">La première est la photo principale.</p><div class="shots"></div><label class="drop"><input type="file" accept="image/*" multiple>Ajouter des photos</label></section></div>
<div class="save">${check('Visible sur le site', 'published', p.published)}<div class="actions">${old && html`<button type="button" class="danger" data-delete>Supprimer</button>`}<button class="btn">Enregistrer</button></div></div></form>`);
    const form = app.querySelector('.edit'), variants = form.querySelector('.variants');
    const mode = () => { const o = form.delivery.value === 'on_order'; form.querySelector('.mode-hint').textContent = o ? 'Pas de limite de stock. Indique le délai à annoncer.' : 'Le stock est suivi pour chaque taille.'; form.querySelector('.lead').hidden = !o; form.classList.toggle('no-stock', o); };
    form.addEventListener('change', e => { if (e.target.name === 'delivery') mode(); }); mode();
    const draw = () => { form.querySelector('.shots').innerHTML = html`${images.map((x, n) => html`<div><img src="${x.path ? api.imageUrl(x.path) : x.preview}" alt="Photo ${n + 1}">${n > 0 && html`<button type="button" data-first="${n}">Mettre en premier</button>`}<button type="button" data-remove="${n}">Retirer</button></div>`)}`; };
    draw();
    form.addEventListener('click', e => {
      const d = e.target.dataset;
      if ('more' in d) variants.insertAdjacentHTML('beforeend', row());
      if ('drop' in d) e.target.closest('.variant').remove();
      if (d.remove) { images.splice(d.remove, 1); draw(); }
      if (d.first) { images.unshift(...images.splice(d.first, 1)); draw(); }
    });
    form.querySelector('[type=file]').addEventListener('change', e => { images.push(...[...e.target.files].map(file => ({ file, preview: URL.createObjectURL(file) }))); e.target.value = ''; draw(); });
    submit('.edit', async f => {
      const price_cents = toCents(f.get('price')) || stop('Le prix doit être un montant supérieur à 0, par exemple 49,90.');
      const sizes = [...variants.children].map(r => ({ id: Number(r.dataset.id) || null, size: r.querySelector('.size').value.trim(), stock: Math.max(0, parseInt(r.querySelector('.stock-in').value) || 0), stock_before: Number(r.dataset.before) || 0 })).filter(v => v.size);
      if (!sizes.length) stop('Ajoute au moins une taille, par exemple « Unique ».');
      const lead_min_days = Number(f.get('lead_min_days')), lead_max_days = Number(f.get('lead_max_days'));
      if (lead_max_days < lead_min_days) stop('Le délai maximum doit être supérieur ou égal au minimum.');
      const blobs = await Promise.all(images.map(x => x.file && shrink(x.file)));
      const sent = [], paths = [];
      try {
        for (const [n, x] of images.entries()) { if (x.path) paths.push(x.path); else { const path = await api.uploadImage(blobs[n]); sent.push(path); paths.push(path); } }
        const text = k => f.get(k).trim();
        await api.saveProduct({ id: old?.id ?? null, slug: slugify(text('name_fr')), ...(old && { slug: old.slug }), category_id: Number(f.get('category_id')), brand: text('brand'), name_fr: text('name_fr') || stop('Le nom est obligatoire.'), name_en: text('name_en'),
          description_fr: text('description_fr'), description_en: text('description_en'), price_cents, delivery: f.get('delivery'), lead_min_days, lead_max_days, images: paths, published: f.has('published'), variants: sizes });
      } catch (e) { await api.removeImages(sent); throw e; }
      await api.removeImages(p.images.filter(x => !paths.includes(x)));
      forget(); visit('/admin/produits');
    });
    click('[data-delete]', async () => { if (!await ask('Supprimer ce produit ?', 'Le produit et ses photos seront supprimés définitivement. Pour le retirer sans le perdre, décoche « Visible sur le site ».', 'Supprimer')) return; await api.deleteProduct(old); forget(); visit('/admin/produits'); });
  }

  async function withdrawals() {
    const list = await api.withdrawals();
    if (!active()) return;
    show(html`<h1>Rétractations</h1>${list.length ? html`<ul class="rows plain">${list.map(w => html`<li><div><p><a href="/admin/commande/${w.orders.id}"><strong>${w.orders.number}</strong></a> ${w.handled ? html`<span class="pill delivered">Traitée</span>` : html`<span class="pill new">À traiter</span>`}</p><p>${w.name}, <a href="mailto:${w.orders.email}">${w.orders.email}</a></p><p class="hint">${when(w.created_at)}</p>${w.message && html`<p class="text">${w.message}</p>`}</div><button data-w="${w.id}" data-to="${w.handled ? '' : '1'}">${w.handled ? 'Rouvrir' : 'Marquer comme traitée'}</button></li>`)}</ul>` : html`<p>Aucune demande de rétractation.</p>`}`);
    click('[data-w]', async b => { await api.handleWithdrawal(Number(b.dataset.w), !!b.dataset.to); await reload('Demande mise à jour.'); });
  }

  async function settings() {
    const [s, cats] = await Promise.all([api.settings(), api.adminCategories()]);
    if (!active()) return;
    const cat = (c = {}) => html`<form class="cat" data-id="${c.id}">${field('Nom en français', 'name_fr', c.name_fr, html`required maxlength="60"`)}${field('Nom en anglais', 'name_en', c.name_en, html`maxlength="60"`)}<button class="btn">${c.id ? 'Enregistrer' : 'Ajouter'}</button></form>`;
    // Vitrine sans SIRET : seuls les réglages utiles. /admin/reglages?vente=1 affiche tout, pour préparer l'ouverture des ventes.
    const simple = showcase(s) && !new URLSearchParams(location.search).has('vente');
    const lacks = Object.keys(LABELS).filter(k => s[k] === '' || s[k] == null).map(k => LABELS[k]);
    const fees = html`<div class="two">${field('Frais de livraison en euros', 'shipping', toPrice(s.shipping_cents), html`inputmode="decimal"`)}${field('Offerte dès, en France (facultatif)', 'free', toPrice(s.free_shipping_from_cents), html`inputmode="decimal"`)}</div>`;
    const whatsapp = html`${field('Numéro WhatsApp', 'whatsapp', s.whatsapp && `+${s.whatsapp}`, html`type="tel" placeholder="06 12 34 56 78"`)}`;
    const body = simple ? html`<section class="box"><h2>Livraison</h2>${fees}<p class="hint">En point relais, en France et dans l’Union européenne. En stock : 3 à 5 jours ouvrés. Sur commande : 10 à 15 jours, à modifier sur chaque article si besoin.</p></section>
<section class="box"><h2>WhatsApp</h2>${whatsapp}<p class="hint">Les clients envoient leur panier à ce numéro, avec leurs coordonnées.</p></section>`
      : html`<div><section class="box"><h2>Vente</h2>${check('Boutique ouverte aux commandes', 'shop_open', s.shop_open)}
${fees}
${area('Comment payer, en français', 'payment_fr', s.payment_fr)}${area('Comment payer, en anglais', 'payment_en', s.payment_en)}</section>
<section class="box"><h2>Contact</h2>${field('E-mail, reçoit aussi les commandes', 'contact_email', s.contact_email, html`type="email"`)}${field('Téléphone', 'phone', s.phone)}${whatsapp}<p class="hint">Après la commande, le client arrive sur cette conversation avec son numéro de commande. Tant que la boutique est fermée, il peut y envoyer son panier, sans commande ni paiement. Laisse vide pour ne pas utiliser WhatsApp.</p></section></div>
<section class="box"><h2>Pages légales</h2><p class="hint">Ces informations sont publiques. Elles remplissent les mentions légales et les conditions de vente.</p>
${field('Nom ou raison sociale', 'legal_name', s.legal_name)}${field('Statut, par exemple micro-entrepreneur', 'legal_form', s.legal_form)}${field('Adresse', 'address', s.address)}
${field('SIRET', 'siret', s.siret)}${field('TVA : numéro ou mention d’exonération', 'vat', s.vat)}${field('Responsable de la publication', 'director', s.director)}${area('Médiateur de la consommation : nom, adresse, site', 'mediator', s.mediator, 3)}</section>`;
    show(html`<h1>Réglages</h1>${!simple && html`${lacks.length ? html`<p class="notice"><strong>À remplir avant d’ouvrir la boutique :</strong> ${lacks.join(', ')}.</p>` : s.shop_open ? html`<p class="notice good"><strong>La boutique est ouverte.</strong> Les clients peuvent commander.</p>` : html`<p class="notice good"><strong>Tout est prêt.</strong> Coche « Boutique ouverte aux commandes » pour commencer à vendre.</p>`}`}
<form class="conf"><div class="cols">${body}</div><div class="save"><span class="hint">Les changements sont visibles tout de suite sur le site.</span><button class="btn">Enregistrer</button></div></form>
<section class="box"><h2>Catégories</h2>${cats.map(cat)}${cat()}</section>`);
    submit('.conf', async f => {
      const out = { shipping_cents: toCents(f.get('shipping')), free_shipping_from_cents: toCents(f.get('free')) };
      if (!simple) out.shop_open = f.has('shop_open');
      if (!simple) for (const k of ['payment_fr', 'payment_en', 'contact_email', 'phone', 'legal_name', 'legal_form', 'address', 'siret', 'vat', 'director', 'mediator']) out[k] = f.get(k).trim();
      out.whatsapp = toWhatsapp(f.get('whatsapp')) ?? stop('Le numéro WhatsApp est incorrect. Écris-le comme 06 12 34 56 78 ou +33 6 12 34 56 78.');
      const missing = Object.keys(LABELS).filter(k => out[k] === '' || out[k] === null);
      if (out.shop_open && missing.length) stop(`Pour ouvrir la boutique, il manque : ${missing.map(k => LABELS[k]).join(', ')}.`);
      await api.saveSettings(out); forget(); await reload('Réglages enregistrés.');
    });
    app.querySelectorAll('.cat').forEach(el => el.addEventListener('submit', e => { e.preventDefault(); act(el, async () => {
      const f = new FormData(el), name_fr = f.get('name_fr').trim(), cid = Number(el.dataset.id) || undefined;
      if (!name_fr) stop('Le nom est obligatoire.');
      await api.saveCategory({ id: cid, name_fr, name_en: f.get('name_en').trim(), ...(!cid && { slug: slugify(name_fr), position: cats.length + 1 }) });
      forget(); await reload('Catégorie enregistrée.');
    }); }));
  }
}
