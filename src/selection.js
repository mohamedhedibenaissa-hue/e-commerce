import { t, tr, euros } from './i18n.js';

/** Boutique fermée mais WhatsApp renseigné : le client peut envoyer son panier, sans passer de commande. */
export const selecting = s => !s.shop_open && !!s.whatsapp;
export const selectionUrl = (c, s) => `https://wa.me/${s.whatsapp}?text=${encodeURIComponent([t('pickHello'),
  ...c.items.map(({ p, v, qty }) => t('pickLine', { n: tr(p, 'name'), s: v.size, q: qty, p: euros(p.price_cents * qty) })),
  `${t('total')} : ${euros(c.total)}`].join('\n'))}`;
