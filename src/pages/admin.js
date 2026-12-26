import { html } from '../html.js';
import { euros } from '../i18n.js';
import { api, forget } from '../api/index.js';
import { picture } from './shop.js';

const STATUS = { new: 'Nouvelle', paid: 'Payée', prepared: 'Préparée', shipped: 'Expédiée', delivered: 'Livrée', cancelled: 'Annulée' };
const STEPS = ['new', 'paid', 'prepared', 'shipped', 'delivered'];
const ACTIONS = { paid: 'Marquer comme payée', prepared: 'Marquer comme préparée', shipped: 'Marquer comme expédiée', delivered: 'Marquer comme livrée' };
const LABELS = { legal_name: 'nom ou raison sociale', address: 'adresse', siret: 'SIRET', contact_email: 'e-mail', payment_fr: 'instructions de paiement', shipping_cents: 'frais de livraison' };
const when = d => new Date(d).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
const field = (label, name, value = '', attrs = '') => html`<label>${label}<input name="${name}" value="${value ?? ''}" ${attrs}></label>`;
const area = (label, name, value = '', rows = 4) => html`<label>${label}<textarea name="${name}" rows="${rows}" maxlength="5000">${value}</textarea></label>`;
const check = (label, name, on) => html`<label class="check"><input type="checkbox" name="${name}"${on ? html` checked` : ''}><span>${label}</span></label>`;
const toCents = s => { const n = Number(String(s).replace(/\s|€/g, '').replace(',', '.')); return String(s).trim() && Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null; };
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
  document.title = 'Admin · Allant';
  const [, , section = '', id = ''] = location.pathname.split('/');
  const reload = async message => { await start(app, active); if (message && active()) { const p = app.querySelector('.ok'); if (p) p.textContent = message; } };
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
    app.innerHTML = html`<main class="login"><form class="fields"><h1>Espace admin</h1>${field('E-mail', 'email', '', html`type="email" autocomplete="username" required`)}${field('Mot de passe', 'password', '', html`type="password" autocomplete="current-password" required`)}
<p class="error" role="alert"></p><button class="btn">Se connecter</button><a href="/">Retour au site</a></form></main>`;
    return submit('form', async f => {
      let ok; try { ok = await api.login(f.get('email'), f.get('password')); } catch { stop('E-mail ou mot de passe incorrect.'); }
      if (!ok) stop('Ce compte n’est pas administrateur.');
      await reload();
    });
  }
  const show = body => {
    app.innerHTML = html`<header class="top admin"><div class="wrap"><strong>Allant, admin</strong><nav aria-label="Administration">${[['', 'Commandes'], ['produits', 'Produits'], ['retractations', 'Rétractations'], ['reglages', 'Réglages']].map(([s, l]) =>
      html`<a href="/admin${s && `/${s}`}"${s === section || (section === 'commande' && !s) ? html` aria-current="page"` : ''}>${l}</a>`)}<a href="/">Voir le site</a></nav><button data-logout>Se déconnecter</button></div></header>
<main class="wrap page admin-main"><p class="ok" role="status"></p><p class="error" role="alert"></p>${body}</main>`;
    click('[data-logout]', async () => { await api.logout(); await reload(); });
  };
  try {
    if (!section) await orders(); else if (section === 'commande') await order(); else if (section === 'produits') await (id ? product() : products());
    else if (section === 'retractations') await withdrawals(); else if (section === 'reglages') await settings(); else show(html`<h1>Page introuvable</h1>`);
  } catch (e) { console.error(e); if (active()) { show(html`<h1>Chargement impossible</h1>`); app.querySelector('.error').textContent = explain(e); } }

  async function orders() {
    const q = new URLSearchParams(location.search), status = STATUS[q.get('statut')] ? q.get('statut') : '', page = Math.max(0, (parseInt(q.get('page')) || 1) - 1);
    const { rows, total } = await api.orders(status, page);
    if (!active()) return;
    const url = n => `/admin?${new URLSearchParams({ ...(status && { statut: status }), page: n })}`;
    show(html`<h1>Commandes</h1><nav class="tabs" aria-label="Statut">${[['', 'Toutes'], ...Object.entries(STATUS)].map(([s, l]) => html`<a href="/admin${s && `?statut=${s}`}"${s === status ? html` aria-current="page"` : ''}>${l}</a>`)}</nav>
${rows.length ? html`<ul class="rows">${rows.map(o => html`<li><a href="/admin/commande/${o.id}"><strong>${o.number}</strong><span>${o.name}</span><span>${when(o.created_at)}</span><span>${euros(o.total_cents)}</span>${pill(o.status)}</a></li>`)}</ul>` : html`<p>Aucune commande ici pour le moment.</p>`}
${total > 30 && html`<nav class="pager">${page > 0 && html`<a href="${url(page)}">Précédent</a>`}<span>${page + 1} / ${Math.ceil(total / 30)}</span>${(page + 1) * 30 < total && html`<a href="${url(page + 2)}">Suivant</a>`}</nav>`}`);
  }

  async function order() {
    const o = await api.order(id);
    if (!active()) return;
    const i = STEPS.indexOf(o.status), next = i >= 0 && STEPS[i + 1], back = i > 0 && STEPS[i - 1], w = Array.isArray(o.withdrawals) ? o.withdrawals[0] : o.withdrawals;
    show(html`<p><a href="/admin">Toutes les commandes</a></p><h1>${o.number}</h1><p>${pill(o.status)} ${when(o.created_at)}</p>
${i >= 0 && html`<ol class="steps">${STEPS.map((s, n) => html`<li class="${n <= i ? 'done' : ''}">${STATUS[s]}</li>`)}</ol>`}
<div class="actions">${next && html`<button class="btn" data-status="${next}">${ACTIONS[next]}</button>`}${back && html`<button data-status="${back}">Revenir à « ${STATUS[back]} »</button>`}${i >= 0 && i < 3 && html`<button class="danger" data-status="cancelled">Annuler la commande</button>`}</div>
${w && html`<p class="hint"><strong>Rétractation demandée</strong> le ${when(w.created_at)}. ${w.message}</p>`}
<div class="cols"><section><h2>Articles</h2><ul class="lines">${o.order_items.map(x => html`<li><div><strong>${x.name}</strong><p>Taille ${x.size}, × ${x.qty}<br>${x.delivery === 'express' ? 'Livraison rapide' : `Sur commande, ${x.lead_min_days} à ${x.lead_max_days} jours`}</p></div><span>${euros(x.price_cents * x.qty)}</span></li>`)}</ul>
<p class="row"><span>Livraison</span><span>${euros(o.shipping_cents)}</span></p><p class="row total"><span>Total</span><strong>${euros(o.total_cents)}</strong></p></section>
<section><h2>Client</h2><p>${o.name}<br><a href="mailto:${o.email}">${o.email}</a><br><a href="tel:${o.phone}">${o.phone}</a></p><p>${o.address}<br>${o.address2 && html`${o.address2}<br>`}${o.zip} ${o.city}</p>${o.note && html`<p class="text">${o.note}</p>`}
<h2>Suivi</h2><ul>${o.order_events.sort((a, b) => a.at.localeCompare(b.at)).map(e => html`<li>${STATUS[e.status]}, ${when(e.at)}</li>`)}</ul></section></div>`);
    click('[data-status]', async b => {
      const s = b.dataset.status;
      if (s === 'cancelled' && !confirm('Annuler cette commande ? Le stock sera remis en vente. Cette action est définitive.')) return;
      await api.setStatus(id, s); forget(); await reload(`Statut : ${STATUS[s]}.`);
    });
  }

  async function products() {
    const list = await api.products();
    if (!active()) return;
    show(html`<div class="bar"><h1>Produits</h1><a class="btn" href="/admin/produits/nouveau">Ajouter un produit</a></div>${list.length ? html`<ul class="rows items">${list.map(p => html`<li><a href="/admin/produits/${p.id}"><div class="pic">${picture(p)}</div><strong>${p.name_fr}</strong><span>${euros(p.price_cents)}</span>
<span>${p.delivery === 'on_order' ? 'Sur commande' : `${p.variants.reduce((n, v) => n + v.stock, 0)} en stock`}</span>${!p.published && html`<span class="pill">Masqué</span>`}</a></li>`)}</ul>` : html`<p>Aucun produit. Ajoute le premier pour remplir la boutique.</p>`}`);
  }

  async function product() {
    const [list, cats] = await Promise.all([api.products(), api.adminCategories()]);
    if (!active()) return;
    const old = list.find(x => String(x.id) === id);
    if (!old && id !== 'nouveau') return show(html`<h1>Produit introuvable</h1>`);
    const p = old || { images: [], variants: [], delivery: 'express', lead_min_days: 10, lead_max_days: 20, published: true };
    let images = p.images.map(path => ({ path })); // { path } déjà en ligne, { file } à envoyer
    const row = (v = {}) => html`<div class="variant" data-id="${v.id}" data-before="${v.stock}"><label>Taille<input class="size" value="${v.size}" maxlength="20"></label><label class="stock-col">Stock<input class="stock-in" type="number" min="0" step="1" value="${v.stock ?? 0}"></label><button type="button" data-drop>Retirer</button></div>`;
    show(html`<p><a href="/admin/produits">Tous les produits</a></p><h1>${old ? p.name_fr : 'Nouveau produit'}</h1><form class="fields edit">
<div class="two">${field('Nom en français', 'name_fr', p.name_fr, html`required maxlength="150"`)}${field('Nom en anglais (facultatif)', 'name_en', p.name_en, html`maxlength="150"`)}</div>
<div class="two"><label>Catégorie<select name="category_id">${cats.map(c => html`<option value="${c.id}"${c.id === p.category_id ? html` selected` : ''}>${c.name_fr}</option>`)}</select></label>${field('Prix TTC en euros', 'price', toPrice(p.price_cents), html`inputmode="decimal" required`)}</div>
${field('Marque (facultatif)', 'brand', p.brand, html`maxlength="100"`)}
<div class="two">${area('Description en français', 'description_fr', p.description_fr, 6)}${area('Description en anglais (facultatif)', 'description_en', p.description_en, 6)}</div>
<label>Délai<select name="delivery"><option value="express">Livraison rapide, 24 à 48 h (stock suivi)</option><option value="on_order"${p.delivery === 'on_order' ? html` selected` : ''}>Sur commande (sans limite de stock)</option></select></label>
<div class="two lead">${field('Délai minimum, en jours', 'lead_min_days', p.lead_min_days, html`type="number" min="1" required`)}${field('Délai maximum, en jours', 'lead_max_days', p.lead_max_days, html`type="number" min="1" required`)}</div>
<fieldset><legend>Tailles</legend><div class="variants">${(p.variants.length ? p.variants : [{}]).map(row)}</div><button type="button" data-more>Ajouter une taille</button></fieldset>
<fieldset><legend>Photos, la première est la principale</legend><div class="shots"></div><label>Ajouter des photos<input type="file" accept="image/*" multiple></label></fieldset>
${check('Visible sur le site', 'published', p.published)}<button class="btn">Enregistrer</button></form>${old && html`<button class="danger" data-delete>Supprimer ce produit</button>`}`);
    const form = app.querySelector('.edit'), variants = form.querySelector('.variants');
    const mode = () => { const o = form.delivery.value === 'on_order'; form.querySelector('.lead').hidden = !o; form.classList.toggle('no-stock', o); };
    form.delivery.addEventListener('change', mode); mode();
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
    click('[data-delete]', async () => { if (!confirm('Supprimer définitivement ce produit et ses photos ?')) return; await api.deleteProduct(old); forget(); visit('/admin/produits'); });
  }

  async function withdrawals() {
    const list = await api.withdrawals();
    if (!active()) return;
    show(html`<h1>Rétractations</h1>${list.length ? html`<ul class="rows plain">${list.map(w => html`<li><a href="/admin/commande/${w.orders.id}"><strong>${w.orders.number}</strong></a><span>${w.name}, ${w.orders.email}</span><span>${when(w.created_at)}</span><span class="text">${w.message}</span><button data-w="${w.id}" data-to="${w.handled ? '' : '1'}">${w.handled ? 'Rouvrir' : 'Marquer comme traitée'}</button></li>`)}</ul>` : html`<p>Aucune demande de rétractation.</p>`}`);
    click('[data-w]', async b => { await api.handleWithdrawal(Number(b.dataset.w), !!b.dataset.to); await reload('Demande mise à jour.'); });
  }

  async function settings() {
    const [s, cats] = await Promise.all([api.settings(), api.adminCategories()]);
    if (!active()) return;
    const cat = (c = {}) => html`<form class="cat" data-id="${c.id}">${field('Nom en français', 'name_fr', c.name_fr, html`required maxlength="60"`)}${field('Nom en anglais', 'name_en', c.name_en, html`maxlength="60"`)}<button class="btn">${c.id ? 'Enregistrer' : 'Ajouter'}</button></form>`;
    show(html`<h1>Réglages</h1><form class="fields conf"><h2>Vente</h2>${check('Boutique ouverte aux commandes', 'shop_open', s.shop_open)}
<div class="two">${field('Frais de livraison en euros', 'shipping', toPrice(s.shipping_cents), html`inputmode="decimal"`)}${field('Livraison offerte à partir de (facultatif)', 'free', toPrice(s.free_shipping_from_cents), html`inputmode="decimal"`)}</div>
<div class="two">${area('Comment payer, en français', 'payment_fr', s.payment_fr)}${area('Comment payer, en anglais', 'payment_en', s.payment_en)}</div>
<h2>Contact et pages légales</h2><p>Ces informations sont publiques. Elles remplissent les mentions légales et les conditions de vente.</p>
<div class="two">${field('E-mail, reçoit aussi les commandes', 'contact_email', s.contact_email, html`type="email"`)}${field('Téléphone', 'phone', s.phone)}</div>
<div class="two">${field('Nom ou raison sociale', 'legal_name', s.legal_name)}${field('Statut, par exemple micro-entrepreneur', 'legal_form', s.legal_form)}</div>${field('Adresse', 'address', s.address)}
<div class="two">${field('SIRET', 'siret', s.siret)}${field('TVA : numéro ou mention d’exonération', 'vat', s.vat)}</div>${field('Responsable de la publication', 'director', s.director)}${area('Médiateur de la consommation : nom, adresse, site', 'mediator', s.mediator, 3)}<button class="btn">Enregistrer</button></form>
<h2>Catégories</h2><div class="catlist">${cats.map(cat)}${cat()}</div>`);
    submit('.conf', async f => {
      const out = { shop_open: f.has('shop_open'), shipping_cents: toCents(f.get('shipping')), free_shipping_from_cents: toCents(f.get('free')) };
      for (const k of ['payment_fr', 'payment_en', 'contact_email', 'phone', 'legal_name', 'legal_form', 'address', 'siret', 'vat', 'director', 'mediator']) out[k] = f.get(k).trim();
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
