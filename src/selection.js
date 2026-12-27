import { t, tr, euros } from './i18n.js';

/** Boutique fermée mais WhatsApp renseigné : le client peut envoyer son panier, sans passer de commande. */
export const selecting = s => !s.shop_open && !!s.whatsapp;
/** Message WhatsApp : le panier, puis les coordonnées saisies par le client. */
export const selectionUrl = (c, s, who) => `https://wa.me/${s.whatsapp}?text=${encodeURIComponent([t('pickHello'),
  ...c.items.map(({ p, v, qty }) => t('pickLine', { n: tr(p, 'name'), s: v.size, q: qty, p: euros(p.price_cents * qty) })),
  `${t('shipping')} : ${c.shipping ? euros(c.shipping) : t('free')}`, `${t('total')} : ${euros(c.total)}`, '',
  `${who.first} ${who.last}`, who.phone, who.email, who.address, who.address2 || null, `${who.zip} ${who.city}`, who.note ? `\n${who.note}` : null].filter(l => l !== null).join('\n'))}`;
