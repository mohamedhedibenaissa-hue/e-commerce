import { checkCaptcha, email, esc, euros, layout, Refusal, rpc, sendMail, serve, settings, text, type Env } from '../_shared/server.ts';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Union européenne, comme dans la base et le formulaire du site.
const COUNTRIES = 'FR AT BE BG CY CZ DE DK EE ES FI GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK'.split(' ');

function parse(body: Record<string, unknown>) {
  const order = {
    client_key: text(body, 'client_key', 36), lang: body.lang === 'en' ? 'en' : 'fr',
    name: text(body, 'name', 120), email: email(body), phone: text(body, 'phone', 30),
    address: text(body, 'address', 200), address2: text(body, 'address2', 200, false),
    country: text(body, 'country', 2), relay: text(body, 'relay', 200, false), zip: text(body, 'zip', 12), city: text(body, 'city', 100), note: text(body, 'note', 1000, false),
    expected_total_cents: body.expected_total_cents, items: [] as { variant_id: number; qty: number }[],
  };
  if (!UUID.test(order.client_key)) throw new Refusal('invalid', 'client_key');
  if (!/^\+?[\d\s().-]{8,}$/.test(order.phone)) throw new Refusal('invalid', 'phone');
  if (!COUNTRIES.includes(order.country)) throw new Refusal('invalid', 'country');
  // France métropolitaine : les codes 97 et 98 (outre-mer) ont d'autres tarifs de livraison.
  if (!(order.country === 'FR' ? /^(?!9[78])\d{5}$/ : /^[A-Za-z0-9 -]{3,12}$/).test(order.zip)) throw new Refusal('invalid', 'zip');
  if (!Number.isInteger(order.expected_total_cents)) throw new Refusal('invalid');
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > 30) throw new Refusal('invalid', 'items');
  for (const i of body.items) {
    if (!Number.isSafeInteger(i?.variant_id) || !Number.isInteger(i?.qty) || i.qty < 1 || i.qty > 10) throw new Refusal('invalid', 'items');
    order.items.push({ variant_id: i.variant_id, qty: i.qty });
  }
  return order;
}

// deno-lint-ignore no-explicit-any
function details(o: any, lang: string) {
  const en = lang === 'en';
  // deno-lint-ignore no-explicit-any
  const rows = o.items.map((i: any) => `<tr><td style="padding:8px 0;border-top:1px solid #e3dacb">${esc(i.name)}<br><small>${en ? 'Size' : 'Taille'} ${esc(i.size)}, ${i.qty} × ${euros(i.price_cents, lang)}<br>${
    i.delivery === 'express' ? (en ? 'Fast delivery' : 'Livraison rapide') + (o.country !== 'FR' ? '' : en ? ', 3 to 5 working days' : ', 3 à 5 jours ouvrés')
      : (en ? `Made to order, ${i.lead_min_days} to ${i.lead_max_days} days` : `Sur commande, ${i.lead_min_days} à ${i.lead_max_days} jours`)}</small></td>
<td style="padding:8px 0;border-top:1px solid #e3dacb;text-align:right;vertical-align:top">${euros(i.price_cents * i.qty, lang)}</td></tr>`).join('');
  return `<table style="width:100%;border-collapse:collapse">${rows}
<tr><td style="padding:8px 0;border-top:1px solid #e3dacb">${en ? 'Pickup point delivery' : 'Livraison en point relais'}</td><td style="border-top:1px solid #e3dacb;text-align:right">${euros(o.shipping_cents, lang)}</td></tr>
<tr><td><b>Total</b></td><td style="text-align:right"><b>${euros(o.total_cents, lang)}</b></td></tr></table>
<p>${[o.name, o.address, o.address2, `${o.zip} ${o.city}, ${new Intl.DisplayNames([lang], { type: 'region' }).of(o.country)}`,
    o.relay && `${en ? 'Preferred pickup point' : 'Point relais souhaité'} : ${o.relay}`].filter(Boolean).map(esc).join('<br>')}</p>`;
}

export const createOrder = (req: Request, env: Env) => serve(req, async body => {
  if (body.website) throw new Refusal('invalid'); // champ piège, invisible pour un humain
  const input = parse(body);
  await checkCaptcha(env, body.captcha);
  const o = await rpc(env, 'place_order', input);
  if (o.created) {
    try {
      const s = await settings(env), en = o.lang === 'en', site = (env('SITE_URL') || '').replace(/\/$/, '') + (en ? '/en' : '');
      const pay = esc((en && s.payment_en) || s.payment_fr).replace(/\n/g, '<br>');
      await Promise.all([
        sendMail(env, { to: o.email, reply_to: s.contact_email, subject: `${en ? 'Order' : 'Commande'} ${o.number}`,
          html: layout(en ? `Thank you, order ${o.number} is confirmed` : `Merci, la commande ${o.number} est enregistrée`, `
<h2 style="font-size:16px">${en ? 'How to pay' : 'Comment payer'}</h2><p>${pay}</p>${details(o, o.lang)}
<p>${en ? 'You have 14 days after delivery to change your mind.' : 'Vous avez 14 jours après la livraison pour changer d’avis.'}
<a href="${esc(site)}/retractation">${en ? 'Withdraw from the contract here' : 'Renoncer au contrat ici'}</a><br>
<a href="${esc(site)}/infos/cgv">${en ? 'Terms of sale' : 'Conditions générales de vente'}</a></p>
<p>${[s.legal_name, s.address, s.contact_email].map(esc).join('<br>')}</p>`) }),
        sendMail(env, { to: s.contact_email, reply_to: o.email, subject: `Nouvelle commande ${o.number} : ${euros(o.total_cents, 'fr')}`,
          html: layout(`Nouvelle commande ${esc(o.number)}`, `${details(o, 'fr')}<p>${esc(o.email)}<br>${esc(o.phone)}</p>${o.note ? `<p>${esc(o.note)}</p>` : ''}
<p><a href="${esc((env('SITE_URL') || '').replace(/\/$/, ''))}/admin">Ouvrir l’espace admin</a></p>`) }),
      ]);
    } catch { console.error('e-mails de commande non envoyés'); }
  }
  return { number: o.number, total_cents: o.total_cents };
});
