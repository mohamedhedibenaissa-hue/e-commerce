const words = {
  all: ['Tout', 'All'], shop: ['Boutique', 'Shop'], cart: ['Panier', 'Cart'], close: ['Fermer', 'Close'], skip: ['Aller au contenu', 'Skip to content'],
  hero: ['Votre tenue, à votre rythme.', 'Your outfit, at your pace.'],
  express: ['Livraison rapide', 'Fast delivery'], on_order: ['Sur commande', 'Made to order'],
  expressTitle: ['Chez vous en 24 à\u00a048\u00a0h', 'With you in 24 to\u00a048\u00a0h'],
  orderTitle: ['Préparé sur commande', 'Ordered in for you'],
  expressText: ['En stock, expédié dès réception du paiement.', 'In stock, sent as soon as payment is received.'],
  orderText: ['Commandé spécialement pour vous, délai indiqué sur chaque fiche.', 'Ordered specially for you, with the lead time on each page.'],
  days: ['{a} à {b}\u00a0jours', '{a} to {b}\u00a0days'], hours: ['24 à 48\u00a0h', '24 to 48\u00a0h'],
  seeAll: ['Tout voir', 'See all'], categories: ['Catégories', 'Categories'], delivery: ['Délai', 'Delivery'], category: ['Catégorie', 'Category'],
  size: ['Taille', 'Size'], sort: ['Trier par', 'Sort by'], newest: ['Nouveautés', 'Newest'], cheap: ['Prix croissant', 'Price, low to high'], dear: ['Prix décroissant', 'Price, high to low'],
  count: ['{n} articles', '{n} items'], one: ['1 article', '1 item'], none: ['Aucun article ne correspond.', 'No items match.'], clear: ['Effacer les filtres', 'Clear filters'],
  soon: ['Les premiers articles arrivent bientôt.', 'The first items are coming soon.'],
  prev: ['Précédent', 'Previous'], next: ['Suivant', 'Next'], pages: ['Pages', 'Pages'],
  soldOut: ['Épuisé', 'Sold out'], left: ['Plus que {n} en stock', 'Only {n} left'], add: ['Ajouter au panier', 'Add to cart'], pickSize: ['Choisissez une taille', 'Choose a size'],
  tax: ['Prix TTC, hors livraison', 'Tax included, delivery not included'], more: ['À voir aussi', 'You may also like'],
  returns: ['14 jours pour changer d’avis', '14 days to change your mind'], photo: ['Photo {n}', 'Photo {n}'],
  cartEmpty: ['Votre panier est vide.', 'Your cart is empty.'], browse: ['Voir les articles', 'Browse items'], qty: ['Quantité', 'Quantity'], less: ['Retirer un', 'Remove one'], plus: ['Ajouter un', 'Add one'],
  subtotal: ['Sous-total', 'Subtotal'], shipping: ['Livraison', 'Delivery'], free: ['Offerte', 'Free'], total: ['Total', 'Total'], checkout: ['Passer commande', 'Check out'],
  mixed: ['Votre panier mélange les deux délais : tout part ensemble, quand les articles sur commande sont prêts.', 'Your cart mixes both lead times: everything ships together once the made-to-order items are ready.'],
  details: ['Vos coordonnées', 'Your details'], name: ['Nom et prénom', 'Full name'], email: ['E-mail', 'Email'], phone: ['Téléphone', 'Phone'],
  address: ['Adresse', 'Address'], address2: ['Complément (facultatif)', 'Apartment, floor (optional)'], zip: ['Code postal', 'Postcode'], city: ['Ville', 'City'], note: ['Message (facultatif)', 'Message (optional)'],
  metro: ['Livraison en France métropolitaine.', 'Delivery to mainland France.'],
  payTitle: ['Paiement', 'Payment'], payNote: ['Le paiement se fait hors du site. Les instructions s’affichent après la validation.', 'Payment happens outside this site. You will see how to pay after ordering.'],
  accept: ['J’accepte les', 'I accept the'], terms: ['conditions générales de vente', 'terms of sale'], order: ['Commander avec obligation de paiement', 'Order with obligation to pay'], sending: ['Envoi en cours…', 'Sending…'],
  closed: ['Les commandes ne sont pas encore ouvertes.', 'Ordering is not open yet.'],
  thanks: ['Merci, votre commande est enregistrée.', 'Thank you, your order is confirmed.'], number: ['Commande {n}', 'Order {n}'], keep: ['Notez ce numéro : il vous sera demandé pour toute question.', 'Keep this number: we will ask for it if you contact us.'], howPay: ['Comment payer', 'How to pay'],
  lost: ['Page introuvable', 'Page not found'], lostText: ['Cette page n’existe pas ou n’est plus en ligne.', 'This page does not exist or is no longer online.'], home: ['Retour à l’accueil', 'Back to home'], retry: ['Réessayer', 'Try again'],
  withdraw: ['Renoncer au contrat ici', 'Withdraw from the contract here'], withdrawTitle: ['Rétractation', 'Withdrawal'],
  withdrawText: ['Vous avez 14 jours après la réception pour changer d’avis, sans vous justifier. Indiquez votre commande : nous vous envoyons un accusé de réception.', 'You have 14 days after delivery to change your mind, without giving a reason. Tell us your order and we will send an acknowledgement.'],
  orderNumber: ['Numéro de commande', 'Order number'], which: ['Articles concernés, si ce n’est pas toute la commande (facultatif)', 'Items concerned, if not the whole order (optional)'], confirmWithdraw: ['Confirmer la rétractation', 'Confirm withdrawal'],
  withdrawn: ['Rétractation enregistrée pour la commande {n}, le {d}.', 'Withdrawal recorded for order {n} on {d}.'], mailed: ['Un accusé de réception vous a été envoyé par e-mail.', 'We have emailed you an acknowledgement.'], notMailed: ['Conservez une copie de cette page comme preuve.', 'Keep a copy of this page as proof.'],
  notice: ['Mentions légales', 'Legal notice'], cgv: ['Conditions générales de vente', 'Terms of sale'], privacy: ['Données personnelles', 'Privacy'], ship: ['Livraison et retours', 'Delivery and returns'], help: ['Informations', 'Information'],
  footer: ['Vêtements, sneakers et accessoires.', 'Clothing, sneakers and accessories.'], demo: ['Démonstration : articles inventés, aucune vraie commande.', 'Demo: made-up items, no real orders.'],
  e_shop_closed: ['Les commandes ne sont pas encore ouvertes.', 'Ordering is not open yet.'], e_rate_limited: ['Trop de commandes en peu de temps. Réessayez dans une heure.', 'Too many orders in a short time. Try again in an hour.'],
  e_unavailable: ['Un article n’est plus disponible. Vérifiez votre panier.', 'An item is no longer available. Check your cart.'], e_out_of_stock: ['Stock insuffisant : {d}. Ajustez votre panier.', 'Not enough stock: {d}. Adjust your cart.'],
  e_price_changed: ['Un prix vient de changer. Vérifiez le nouveau total, puis validez de nouveau.', 'A price has just changed. Check the new total, then confirm again.'], e_invalid: ['Une information est incorrecte. Vérifiez le formulaire.', 'Something is not right. Check the form.'],
  e_order_not_found: ['Aucune commande ne correspond à ce numéro et cet e-mail.', 'No order matches this number and email.'], e_captcha: ['La vérification anti-robot n’a pas abouti. Réessayez.', 'The anti-robot check did not complete. Try again.'], e_server: ['La connexion a échoué. Réessayez dans un instant.', 'The connection failed. Try again in a moment.'],
};
export const i18n = { lang: 'fr' };
export const t = (key, vars = {}) => words[key][i18n.lang === 'en' ? 1 : 0].replace(/\{(\w)\}/g, (_, k) => vars[k] ?? '');
/** Champ traduit d'un produit ou d'une catégorie, avec repli sur le français. */
export const tr = (o, field) => (i18n.lang === 'en' && o[`${field}_en`]) || o[`${field}_fr`];
export const euros = cents => new Intl.NumberFormat(i18n.lang === 'en' ? 'en-IE' : 'fr-FR', { style: 'currency', currency: 'EUR' }).format(cents / 100);
export const link = path => (i18n.lang === 'en' ? '/en' : '') + (path === '/' && i18n.lang === 'en' ? '' : path);
export const problem = e => words[`e_${e?.code}`] ? t(`e_${e.code}`, { d: e.detail }) : t('e_server');
export const count = n => n === 1 ? t('one') : t('count', { n });
