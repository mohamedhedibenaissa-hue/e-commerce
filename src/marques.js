// Album des marques : des modèles réels, relevés sur le site officiel de chaque marque d'octobre à décembre 2026. Rien ici n'est à vendre.
// Ajouter une marque : { slug, name, site (domaine officiel), models: [...] }. Ajouter un modèle : m(slug, nom, silhouette, matières fr, matières en, [références]).
// Une référence : r(code, coloris officiel, prix public en centimes, page officielle, couleurs du dessin, { name, out, sizes }).
//   couleurs du dessin : 'dessus renforts accent semelle dessous', en hexadécimal, proches du coloris officiel.
//   out : date de sortie annoncée par la marque, '2026-12-30' ou '2027-01'. Ne rien mettre si la marque ne la donne pas.
//   sizes : première et dernière pointures EU affichées par la marque.
// Silhouettes : court, slim, runner, racer, mid (voir src/dessin.js).
const m = (slug, name, shape, info_fr, info_en, refs) => ({ slug, name, shape, info_fr, info_en, refs });
const r = (code, color, price_cents, url, tones, more = {}) => ({ code, color, price_cents, url, tones: tones.split(' ').map(c => `#${c}`), ...more });
const nike = path => `https://www.nike.com/fr/${path}`;
const adidas = path => `https://www.adidas.fr/${path}.html`;
const ecco = path => `https://fr.ecco.com/produit/${path}`;
const asics = path => `https://www.asics.com/fr/fr-fr/${path}.html`;
const puma = path => `https://eu.puma.com/fr/fr/pd/${path}`;

export const brands = [
  { slug: 'nike', name: 'Nike', site: 'nike.com', models: [
    m('air-max-90', 'Air Max 90', 'runner', 'Semelle intermédiaire en mousse, unité Max Air au talon, semelle extérieure en caoutchouc à motif gaufré, col rembourré.', 'Foam midsole, Max Air unit in the heel, waffle-pattern rubber outsole, padded collar.', [
      r('IX7797-276', 'Neutral Olive/Dark Russet/Phantom/Noir', 15999, nike('t/chaussure-nike-air-max-90-pour-homme-rVb7jBCk/IX7797-276'), '8b8a6b 5a3a2c 1a1a1a e6e0d0 1a1a1a', { sizes: [36, 49.5] }),
      r('IM9616-002', 'Noir/Chrome Yellow/Noir', 14999, nike('t/chaussure-nike-air-max-90-pour-homme-Q5C5KDfv/IM9616-002'), '1b1b1b 2f2f2f f2c400 1b1b1b 3a3a3a', { sizes: [38.5, 49.5] })]),
    m('air-max-plus', 'Air Max Plus', 'runner', 'Mesh et cuir synthétique, unités Max Air, semelle intermédiaire en mousse, semelle extérieure en caoutchouc.', 'Mesh and synthetic leather, Max Air units, foam midsole, rubber outsole.', [
      r('DD4004-001', 'Noir/Noir/Limelight', 19999, nike('t/chaussures-nike-air-max-plus-pour-homme-Nr4g5r/DD4004-001'), '161616 303030 b7e23b 161616 2b2b2b', { sizes: [38.5, 49.5] }),
      r('DM0032-045', 'Dark Smoke Grey/Noir/Cool Grey/Chrome Yellow', 18999, nike('t/chaussure-nike-air-max-plus-pour-homme-XrRCF9wm/DM0032-045'), '55575a 1c1c1c f2c400 9a9c9f 1c1c1c', { sizes: [35.5, 49.5] })]),
    m('p-6000', 'P-6000', 'runner', 'Modèle rétro inspiré des Pegasus 25 et Pegasus 2006. Tissu respirant avec renforts en cuir, semelle en mousse et caoutchouc.', 'Retro model inspired by the Pegasus 25 and Pegasus 2006. Breathable fabric with leather overlays, foam and rubber sole.', [
      r('IX7787-069', 'Iron Grey/Light Army/Metallic Silver/Sail', 12999, nike('t/chaussure-nike-p-6000-pour-homme-WORGt7iS/IX7787-069'), '6c6f72 b9bcbf 8a8b68 efe9da 55585a', { sizes: [35.5, 49.5] }),
      r('IQ0356-002', 'Noir/Smoke Grey/Anthracite/Noir', 11999, nike('t/chaussure-nike-p-6000-pour-homme-FM2YMCAE/IQ0356-002'), '1b1b1b 3b3b3d 7b7d80 1b1b1b 2f2f31', { sizes: [36, 49.5] }),
      r('IX7435-121', 'Summit White/Phantom/Hemp/Summit White', 11999, nike('t/chaussures-nike-p-6000-pour-femme-yb0RRO2e/IX7435-121'), 'f3f1ea dcd6c6 b9a583 f7f5ef cbbfa6', { sizes: [35.5, 44.5] })]),
    m('dunk-low', 'Dunk Low', 'court', 'Silhouette basse de basketball, col rembourré, semelle intermédiaire en mousse et semelle extérieure en caoutchouc.', 'Low basketball silhouette, padded collar, foam midsole and rubber outsole.', [
      r('IQ0431-300', 'Black Spruce and Metallic Gold', 11999, nike('launch/t/nike-sb-dunk-low-pro-black-spruce-and-metallic-gold'), '1d3a33 142923 c6a052 f1ede2 142923', { name: 'SB Dunk Low Pro', out: '2026-12-02' }),
      r('IX5169-300', 'Bog Green/Noir/Luminous Green/Bog Green', 12999, nike('t/chaussure-nike-dunk-low-premium-pour-homme-yrSxPJnq/IX5169-300'), '3d5242 1c1c1c b9e8a0 3d5242 b9e8a0', { name: 'Dunk Low Premium', sizes: [38.5, 49.5] }),
      r('IF7380-001', 'Off Noir and University Gold', 13999, nike('launch/r/IF7380-001'), '2a2927 3b3935 e9ae2d efe9da 2a2927', { name: 'Dunk Low x Union' })]),
    m('air-force-1', 'Air Force 1', 'court', 'Pointe perforée, amorti Nike Air, semelle extérieure en caoutchouc avec points de pivot.', 'Perforated toe, Nike Air cushioning, rubber outsole with pivot points.', [
      r('IV4920-001', 'Black and Venom Green', 14999, nike('launch/t/air-force-1-low-protro-black-and-venom-green-snkrs'), '191919 2c2c2c 7bd13a 191919 6a3fa0', { name: 'Air Force 1 Low Protro', out: '2026-12-30' }),
      r('CW2288-111', 'Blanc/Blanc', 11999, nike('t/chaussure-nike-air-force-1-07-pour-homme-n8juM1H2/CW2288-111'), 'ffffff f4f2ee e7e3da ffffff f1eee7', { name: "Air Force 1 '07", sizes: [35.5, 52.5] })]),
    m('vomero-plus', 'Vomero Plus', 'racer', 'Running sur route. Mousse ZoomX sur toute la longueur, mesh tissé, drop de 10 mm, environ 292 g en 44.', 'Road running. Full-length ZoomX foam, woven mesh, 10 mm drop, about 292 g in size 44.', [
      r('HV8150-017', 'Anthracite/Bright Crimson/University Red/Noir', 17999, nike('t/chaussure-de-running-sur-route-nike-vomero-plus-pour-homme-ZaR7ZyEh'), '34363a 24262a f0413a 45474c 1a1a1a', { sizes: [38.5, 49.5] })]),
    m('alphafly-4', 'Alphafly 4', 'racer', 'Course sur route. Empeigne Atomknit, plaque en fibre de carbone, mousse ZoomX LT, unités Air Zoom, drop de 8 mm, environ 188 g en 42.', 'Road racing. Atomknit upper, carbon fibre plate, ZoomX LT foam, Air Zoom units, 8 mm drop, about 188 g in size 42.', [
      r('IU4686-002', 'Sea Glass/Laser Crimson/Phantom/Burgundy Ash', 27999, nike('t/chaussure-de-course-sur-route-nike-alphafly-4-pour-homme-nOHkKz9h/IU4686-002'), 'cfe3da b5d0c5 ff5a4e f1ede2 7a4a50', { sizes: [38.5, 49.5] })]),
    m('apex', 'Apex', 'racer', 'Course sur route. Deux unités Air Zoom superposées, mousse ZoomX LT, plaque en fibre de carbone, Flyknit X, drop de 0 mm, environ 176 g en 42.', 'Road racing. Two stacked Air Zoom units, ZoomX LT foam, carbon fibre plate, Flyknit X, 0 mm drop, about 176 g in size 42.', [
      r('IU2397-001', 'Noir/Bright Crimson/Volt/Blanc', 34999, nike('t/chaussure-de-course-sur-route-nike-apex-pour-homme-i5YbhKUa/IU2397-001'), '1a1a1a f0413a d3f52f ffffff 1a1a1a', { out: '2027-01' })]),
    m('rejuven8-run', 'Rejuven8 Run 4x4', 'runner', 'Chausson amovible, empeigne en mousse et daim, unité Air encapsulée.', 'Removable bootie, foam and suede upper, encapsulated Air unit.', [
      r('IU3143-001', 'Smoke Grey and Black', 13999, nike('launch/t/womens-rejuven8-run-44-smoke-grey-and-black'), '8d8c89 6b6a68 1c1c1c b9b7b2 1c1c1c', { out: '2026-11-27' })]),
  ] },
  { slug: 'jordan', name: 'Jordan', site: 'nike.com', models: [
    m('air-jordan-4', 'Air Jordan 4', 'mid', 'Empeigne en cuir, col et languette rembourrés. Amorti Max Air et semelle en caoutchouc sur la version Retro.', 'Leather upper, padded collar and tongue. Max Air cushioning and rubber sole on the Retro version.', [
      r('JA3588-200', 'Wild, Wild West', 34999, nike('launch/t/air-jordan-4-bin-23-wild-wild-west'), '8a6243 5c3d2a a8322a e6dcc6 5c3d2a', { name: 'Air Jordan 4 Bin 23', out: '2026-12-30' }),
      r('JA5911-320', 'Light Army/Cargo Khaki/Phantom/Light Silver', 20999, nike('t/chaussure-air-jordan-4-retro-light-army-pour-homme-YCbySOp0/JA5911-320'), '8b8c68 5e6047 c9cbcc ece7da 5e6047', { name: 'Air Jordan 4 Retro', sizes: [35.5, 50.5] })]),
    m('air-jordan-5', 'Air Jordan 5', 'mid', 'Empeigne en cuir vieilli, logo brodé au talon, étiquette tissée dans la languette.', 'Aged leather upper, embroidered heel logo, woven label inside the tongue.', [
      r('IU0734-001', 'Anthracite and Aurora Green', 22499, nike('launch/t/air-jordan-5-retro-og-solefly-anthracite-and-aurora-green'), '35373a 232527 7fd6b0 232527 cfd8d2', { name: 'Air Jordan 5 Retro OG x SoleFly', out: '2026-12-05' })]),
    m('air-jordan-1-low', 'Air Jordan 1 Low', 'court', 'Cuir, pointe perforée, col bas, amorti Nike Air, semelle extérieure en caoutchouc.', 'Leather, perforated toe, low collar, Nike Air cushioning, rubber outsole.', [
      r('IQ5494-001', 'Noir/Scream Green/Dark Smoke Grey/Noir', 13999, nike('t/chaussure-air-jordan-1-low-se-pour-homme-isCbM7fo/IQ5494-001'), '55575a 191919 6fe05a f3f1ea 191919', { name: 'Air Jordan 1 Low SE', sizes: [35.5, 52.5] })]),
    m('air-jordan-1-mid', 'Air Jordan 1 Mid', 'mid', 'Cuir, col mi-montant, technologie Nike Air, semelle extérieure en caoutchouc.', 'Leather, mid-height collar, Nike Air technology, rubber outsole.', [
      r('IQ5492-001', 'Noir/Sequoia/Scream Green/Noir', 14999, nike('t/chaussure-air-jordan-1-mid-se-pour-homme-VzyGEfVh/IQ5492-001'), '3c4336 191919 6fe05a f3f1ea 191919', { name: 'Air Jordan 1 Mid SE', sizes: [35.5, 52.5] })]),
  ] },
  { slug: 'adidas', name: 'adidas', site: 'adidas.fr', models: [
    m('samba-og', 'Samba OG', 'slim', 'Silhouette basse issue du football en salle, semelle extérieure en caoutchouc.', 'Low silhouette from indoor football, rubber outsole.', [
      r('B75806', 'Blanc', 12000, adidas('chaussure-samba-og/B75806'), 'fbfaf6 d9d5cc 1a1a1a b98a56 a87a48'),
      r('B75807', 'Noir', 12000, adidas('chaussure-samba-og/B75807'), '191919 2b2b2b fbfaf6 b98a56 a87a48'),
      r('LB6311', 'Marron', 13000, adidas('chaussure-samba-og/LB6311'), '6b4a35 543827 efe6d6 c09a6c a87a48')]),
    m('handball-spezial', 'Handball Spezial', 'slim', 'Tige en suède, amorti à l’avant-pied, soutien de la voûte plantaire.', 'Suede upper, forefoot cushioning, arch support.', [
      r('M18209', 'Core Black/Core White/Core Black', 10000, adidas('chaussure-handball-spezial/M18209'), '222224 333336 fbfaf6 b98a56 a87a48')]),
    m('campus-00s', 'Campus 00s', 'court', 'Tige en cuir doublée de tissu éponge, semelle intermédiaire blanc cassé.', 'Leather upper with terry lining, off-white midsole.', [
      r('ID1435', 'Wonder White/Cloud White/Gum', 12000, adidas('chaussure-campus-00s/ID1435'), 'ece6da e0d8c8 ffffff f4efe3 b98a56')]),
  ] },
  { slug: 'new-balance', name: 'New Balance', site: 'newbalance.fr', models: [
    m('1906r', '1906R', 'runner', 'Mesh et superpositions synthétiques, semelle intermédiaire ACTEVA LITE, amorti ABZORB au talon, 338,8 g.', 'Mesh with synthetic overlays, ACTEVA LITE midsole, ABZORB heel cushioning, 338.8 g.', [
      r('U19063FT', 'Pink Chalk/Silver Metallic', 16000, 'https://www.newbalance.fr/fr/pd/1906r/U1906RV1_LI-FTW-843152.html', 'edd3d2 c3c6ca d9a9ab f6f3ee a9adb1', { sizes: [36, 50] })]),
  ] },
  { slug: 'asics', name: 'ASICS', site: 'asics.com', models: [
    m('gel-kayano-14', 'GEL-KAYANO 14', 'runner', 'Look running de la fin des années 2000, semelle inspirée de l’original de 2008, technologie GEL.', 'Late-2000s running look, sole inspired by the 2008 original, GEL technology.', [
      r('1203A537-103', 'Cream/Sweet Pink', 17000, asics('gel-kayano-14/p/1203A537-103'), 'f2ead9 d5d3cf f0a9b8 f8f4ea d9b0b6', { sizes: [35.5, 49] }),
      r('1203A537-002', 'Black/Cream', 17000, asics('gel-kayano-14/p/1203A537-002'), '1f1f1f 3a3a3a efe6d2 efe6d2 1f1f1f', { sizes: [35.5, 49] })]),
    m('gel-nyc', 'GEL-NYC', 'runner', 'Basket de la gamme SportStyle.', 'Sneaker from the SportStyle range.', [
      r('1201A789-020', 'Graphite Grey/Black', 15000, asics('gel-nyc/p/1201A789-020'), '6d6f73 4a4c50 1c1c1c d6d4cd 1c1c1c', { sizes: [36, 49] })]),
  ] },
  { slug: 'puma', name: 'PUMA', site: 'puma.com', models: [
    m('speedcat-og', 'Speedcat OG', 'slim', 'Cuir, bande latérale en daim, semelle fine en caoutchouc.', 'Leather, suede side strip, thin rubber sole.', [
      r('398846_01', 'PUMA Black-PUMA White', 11000, puma('sneakers-speedcat-og/398846'), '1b1b1b 2c2c2c ffffff 1b1b1b 2c2c2c', { sizes: [35.5, 48] })]),
    m('palermo', 'Palermo', 'slim', 'Daim, bande latérale en cuir, languette avec étiquette en relief, semelle en caoutchouc.', 'Suede, leather side strip, tongue with embossed label, rubber sole.', [
      r('396463_92', 'Earthy Green-Buttercream', 9000, puma('sneakers-palermo/396463'), '5f6b49 4c573a f3e6b8 b98a56 a87a48', { sizes: [35.5, 48] })]),
    m('suede-classic', 'Suede Classic', 'court', 'Tige en cuir de vache, doublure textile, semelle extérieure en caoutchouc.', 'Cowhide upper, textile lining, rubber outsole.', [
      r('399781_01', 'PUMA Black-PUMA White', 9000, puma('sneakers-suede-classic/399781?swatch=01'), '1f1f20 2e2e30 ffffff ffffff f1eee7', { sizes: [35.5, 48] })]),
  ] },
  { slug: 'converse', name: 'Converse', site: 'converse.com', models: [
    m('chuck-taylor-all-star', 'Chuck Taylor All Star', 'mid', 'Toile, amorti OrthoLite, semelle extérieure en caoutchouc à motif losanges.', 'Canvas, OrthoLite cushioning, diamond-pattern rubber outsole.', [
      r('M9160C', 'Noir', 7500, 'https://www.converse.com/fr/shop/p/chuck-taylor-all-star-unisexe/M9006MP.html', '1c1c1c 262626 ffffff fbfaf6 1c1c1c', { sizes: [35, 54] })]),
  ] },
  { slug: 'ecco', name: 'ECCO', site: 'ecco.com', models: [
    m('biom-2-2', 'BIOM 2.2', 'runner', 'Technologie BIOM NATURAL MOTION, inserts en caoutchouc pour l’adhérence.', 'BIOM NATURAL MOTION technology, rubber inserts for grip.', [
      r('83077459132', 'Blanc, daim', 16000, ecco('ecco-biom-2.2/830774/59132'), 'f5f2ea e6e0d3 cfc6b3 fbfaf6 d9d1c1'),
      r('83076401001', 'Noir, cuir', 18000, ecco('ecco-biom-2.2/830764/01001'), '1c1c1c 2f2f2f 565656 1c1c1c 2f2f2f')]),
    m('gruuv', 'GRUUV', 'court', 'Cuir lisse, membrane GORE-TEX imperméable, semelle souple en caoutchouc, lacets élastiques.', 'Smooth leather, waterproof GORE-TEX membrane, flexible rubber sole, elastic laces.', [
      r('52522401001', 'Noir', 18000, ecco('ecco-gruuv/525224/01001'), '1d1d1d 2d2d2d 6a6a6a 1d1d1d 2d2d2d')]),
    m('soft-7', 'SOFT 7', 'court', 'Cuir souple, semelle intérieure moulée en cuir et tissu, semelle extérieure en PU et TPU.', 'Soft leather, moulded leather and textile insole, PU and TPU outsole.', [
      r('43000401001', 'Noir', 15000, ecco('ecco-soft-7/430004/01001'), '1e1e1e 2b2b2b 4a4a4a f6f3ec e4dfd3')]),
  ] },
];

export const findBrand = slug => brands.find(b => b.slug === slug);
/** Sorties datées, de la plus récente à la plus ancienne, avec leur marque et leur modèle. */
export const releases = () => brands.flatMap(b => b.models.flatMap(model => model.refs.filter(x => x.out).map(ref => ({ brand: b, model, ref }))))
  .sort((a, b) => b.ref.out.localeCompare(a.ref.out));
