// Site sans base de données : catalogue écrit dans src/articles.js, commandes fermées, pas d'admin.
import { articles, whatsapp } from '../articles.js';

const categories = [{ id: 1, slug: 'vetements', name_fr: 'Vêtements', name_en: 'Clothing' }, { id: 2, slug: 'sneakers', name_fr: 'Sneakers', name_en: 'Sneakers' }, { id: 3, slug: 'accessoires', name_fr: 'Accessoires', name_en: 'Accessories' }];
const settings = { shop_open: false, shipping_cents: 1000, free_shipping_from_cents: 10000, whatsapp,
  payment_fr: '', payment_en: '', contact_email: '', phone: '', legal_name: '', legal_form: '', address: '', siret: '', vat: '', director: '', mediator: '' };
const products = articles.map(p => ({ brand: '', description_fr: '', description_en: '', lead_min_days: 10, lead_max_days: 15, ...p, category: categories.find(c => c.id === p.category_id).slug }));

export const imageUrl = name => `/articles/${name}`;
export const catalogue = async () => ({ settings, categories, products });
