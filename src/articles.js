// Catalogue du site tant que la base de données n'est pas branchée (VITE_SANS_BASE). Uniquement de vrais articles.
// Photos dans public/articles. Exemple :
// { id: 1, slug: 'polo-noir', category_id: 1, name_fr: 'Polo noir', name_en: 'Black polo', price_cents: 4000, delivery: 'express',
//   lead_min_days: 10, lead_max_days: 20, images: ['polo-noir.jpg'], variants: [{ id: 10, size: 'M', stock: 2 }] }
// delivery : 'express' (en stock) ou 'on_order' (sur commande).
export const articles = [];

// Numéro WhatsApp qui reçoit les paniers, au format international sans « + ». À changer ici seulement.
export const whatsapp = '33666314484';
