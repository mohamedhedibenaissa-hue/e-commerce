// Produits de démonstration inventés : à remplacer depuis l'espace admin.
export const TAGLINE = 'Vêtements, sneakers et accessoires à découvrir.';
export const collections = [
  { name: 'Vêtements', description: 'T-shirts, sweats, vestes et pantalons.' },
  { name: 'Sneakers', description: 'Paires basses et montantes.' },
  { name: 'Accessoires', description: 'Sacs, casquettes et ceintures.' },
];
const TOPS = 'S, M, L, XL', FEET = '38 à 45', ONE = 'Taille unique';
const rows = [
  ['T-shirt Rivage', 'T-shirts', 'Mixte', 'coton épais, coupe droite', TOPS, 0],
  ['Sneaker Tempo', 'Sneakers basses', 'Mixte', 'cuir lisse, semelle gomme', FEET, 1],
  ['Sac Atelier', 'Sacs', 'Mixte', 'toile enduite, anses longues', ONE, 2],
  ['Sweat Brume', 'Sweats', 'Homme', 'molleton brossé, capuche doublée', TOPS, 0],
  ['Sneaker Palier', 'Sneakers montantes', 'Homme', 'toile, col matelassé', FEET, 1],
  ['Casquette Sillon', 'Casquettes', 'Mixte', 'sergé de coton, visière courbe', ONE, 2],
  ['Veste Escale', 'Vestes', 'Femme', 'coton ciré, deux poches', TOPS, 0],
  ['Sneaker Galet', 'Sneakers basses', 'Femme', 'daim, semelle crantée', FEET, 1],
  ['Ceinture Boucle', 'Ceintures', 'Homme', 'cuir pleine fleur, boucle mate', '85 à 110 cm', 2],
  ['Pantalon Quai', 'Pantalons', 'Mixte', 'toile souple, jambe droite', '36 à 46', 0],
  ['Sneaker Relais', 'Sneakers montantes', 'Femme', 'cuir grainé, lacets plats', FEET, 1],
  ['Sac Détour', 'Sacs', 'Femme', 'cuir souple, fermeture zippée', ONE, 2],
];
const make = (suffix, brand) => ([name, family, audience, notes, volume, c]) => ({
  name: name + suffix, family, audience, notes, volume, brand, price: '', collections: [collections[c].name],
  description: 'Fiche de démonstration, à modifier depuis l’espace admin.',
});
export const products = [...rows.map(make(' II', 'Marque B')), ...rows.map(make('', 'Marque A'))];
