// Catalogue du site tant que la base de données n'est pas branchée (VITE_SANS_BASE). Uniquement de vrais articles.
// Photos dans public/articles. Exemple :
// { id: 1, slug: 'polo-noir', category_id: 1, name_fr: 'Polo noir', name_en: 'Black polo', price_cents: 4000, delivery: 'express',
//   images: ['polo-noir.jpg'], variants: [{ id: 10, size: 'M', stock: 2 }] }
// delivery : 'express' (en stock) ou 'on_order' (sur commande, 10 à 15 jours).
export const articles = [];

// Numéro WhatsApp qui reçoit les paniers, au format international sans « + ». À changer ici tant que la base n'est pas branchée, ainsi que dans la
// migration 20261230000000_livraison.sql, qui le reprend. Ensuite : /admin > Réglages.
export const whatsapp = '33666314484';
