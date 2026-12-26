// Produits de démonstration inventés : à remplacer depuis l'espace admin.
export const collections = [
  { name: 'Eaux de Cologne', description: 'Des eaux fraîches et légères, à porter dès le matin.' },
  { name: 'Eaux de Parfum', description: 'Des compositions plus denses, qui tiennent jusqu’au soir.' },
  { name: 'Coffrets', description: 'Des ensembles prêts à offrir.' },
];
const rows = [
  ['Matin Cédrat', 'Hespéridé', 'Mixte', 'cédrat, petit-grain, musc blanc', 'C'],
  ['Nuit de Figuier', 'Boisé', 'Mixte', 'feuille de figuier, cèdre, lait d’amande', 'P'],
  ['Rose Orage', 'Floral', 'Femme', 'rose, poivre rose, terre humide', 'P'],
  ['Verger Bleu', 'Aromatique', 'Homme', 'pomme verte, sauge, vétiver', 'C'],
  ['Sucre Fumé', 'Gourmand', 'Mixte', 'caramel, tabac blond, vanille', 'P'],
  ['Dune Ambrée', 'Ambré', 'Femme', 'ambre, sel, benjoin', 'P'],
  ['Citron Craie', 'Hespéridé', 'Homme', 'citron, gingembre, accord minéral', 'C'],
  ['Pivoine Papier', 'Floral', 'Femme', 'pivoine, thé blanc, iris', 'C'],
  ['Santal Dimanche', 'Boisé', 'Homme', 'santal, cardamome, lin', 'P'],
  ['Romarin Sauvage', 'Aromatique', 'Mixte', 'romarin, lavande, mousse', 'C'],
  ['Cacao Velours', 'Gourmand', 'Femme', 'cacao, orange, patchouli', 'P'],
  ['Encens Lointain', 'Ambré', 'Homme', 'encens, labdanum, cuir', 'P'],
  ['Bergamote Neuf Heures', 'Hespéridé', 'Mixte', 'bergamote, thé noir, néroli', 'C'],
  ['Jasmin Minuit', 'Floral', 'Femme', 'jasmin, prune, bois sombre', 'P'],
];
const labels = { C: ['Eaux de Cologne', '100 ml'], P: ['Eaux de Parfum', '50 ml'] };
const make = ([name, family, audience, notes, kind]) => ({
  name, family, audience, notes, brand: 'Ambrelune', price: '', volume: labels[kind][1], collections: [labels[kind][0]],
  description: `Un parfum ${family.toLowerCase()} construit autour de trois notes : ${notes}. Fiche de démonstration, à modifier depuis l’espace admin.`,
});
export const products = [
  ...rows.map(make),
  ...rows.map(r => ({ ...make(r), name: `${r[0]} — coffret`, volume: `${labels[r[4]][1]} + 10 ml`, collections: ['Coffrets', labels[r[4]][0]] })),
];
