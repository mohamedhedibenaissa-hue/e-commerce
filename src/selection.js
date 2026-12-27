import { i18n, t, tr, euros } from './i18n.js';

/** Boutique fermée mais WhatsApp renseigné : le client peut envoyer son panier, sans passer de commande. */
export const selecting = s => !s.shop_open && !!s.whatsapp;
/** Pays livrés : l'Union européenne, la France en premier. */
export const countries = () => {
  const names = new Intl.DisplayNames([i18n.lang], { type: 'region' });
  const rest = 'AT BE BG CY CZ DE DK EE ES FI GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK'.split(' ').map(c => [c, names.of(c)]);
  return [['FR', 'France'], ...rest.sort((a, b) => a[1].localeCompare(b[1], i18n.lang))];
};
/** Message WhatsApp : le panier, puis les coordonnées saisies par le client. */
export const selectionUrl = (c, s, who) => `https://wa.me/${s.whatsapp}?text=${encodeURIComponent([t('pickHello'),
  ...c.items.map(({ p, v, qty }) => t('pickLine', { n: tr(p, 'name'), s: v.size, q: qty, p: euros(p.price_cents * qty) })),
  `${t('relayFee')} : ${c.shipping ? euros(c.shipping) : t('free')}`, `${t('total')} : ${euros(c.total)}`, '',
  `${who.first} ${who.last}`, who.phone, who.email, who.address, who.address2 || null, `${who.zip} ${who.city}, ${countries().find(([c]) => c === who.country)[1]}`,
  who.relay ? `${t('relayLine')} : ${who.relay}` : null, who.note ? `\n${who.note}` : null].filter(l => l !== null).join('\n'))}`;
