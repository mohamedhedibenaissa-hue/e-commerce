// Dessin affiché tant qu'un produit n'a pas de photo.
const INK = '#2b1233';
const TINTS = [['#eef3b0', '#b9c71a'], ['#f8d6e2', '#e0668f'], ['#cfe8e2', '#2f9583'], ['#fbdcb8', '#e08a2c'], ['#dcd6f5', '#6a55c2']];
const line = d => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
const sole = '<path d="M62 312h278v14a18 18 0 0 1-18 18H80a18 18 0 0 1-18-18z" fill="#fff"/>';
const SHAPES = {
  'T-shirts': c => `<path fill="${c}" d="M145 110 70 150l28 72 36-16v154h132V206l36 16 28-72-75-40c-14 26-96 26-110 0z"/>${line('M145 110c14 26 96 26 110 0')}`,
  Sweats: c => `<path fill="${c}" d="M142 128 84 166 62 330h42l26-96v126h140V234l26 96h42l-22-164-58-38z"/><path fill="${INK}" d="M142 130c-6-62 122-62 116 0-22 38-94 38-116 0z"/>
<path fill="#fff" opacity=".35" d="M160 282h80l16 50H144z"/>${line('M182 160v44M218 160v44')}`,
  Vestes: c => `<path fill="${c}" d="M148 104 86 142 62 330h44l24-110v144h140V220l24 110h44l-24-188-62-38-52 26z"/><path fill="${INK}" d="m148 104 52 26 52-26 12 34-64 26-64-26z"/>${line('M200 166v196M152 290h26M222 290h26')}`,
  Pantalons: c => `<path fill="${c}" d="M138 96h124l22 278h-62l-22-168-22 168h-62z"/><path fill="${INK}" d="M138 96h124l2 24H136z"/>${line('M200 122v50M152 142l-10 26M248 142l10 26')}`,
  'Sneakers basses': c => `<path fill="${c}" d="M62 312v-92c24 18 60 16 78-10l78 52c40 12 122 4 122 50z"/>${sole}<path fill="${INK}" d="M62 220c24 18 60 16 78-10l12 8c-20 32-62 38-90 24z"/>${line('M178 252l18-20M204 268l18-20M230 280l14-20')}`,
  'Sneakers montantes': c => `<path fill="${c}" d="M62 312V136h96l14 100 52 28c44 10 116 6 116 48z"/>${sole}<path fill="${INK}" d="M62 136h96l3 24H62z"/>${line('M142 184h36M146 214h38M176 250l20-18M206 268l18-20')}`,
  Sacs: c => `${line('M142 190c0-110 116-110 116 0')}<path fill="${c}" d="M92 180h216l18 180H74z"/><path fill="${INK}" d="M88 220h224l3 26H85z"/><rect x="184" y="212" width="32" height="44" rx="6" fill="#fff"/>`,
  Casquettes: c => `<path fill="${c}" d="M88 284c0-140 204-150 214-10z"/><path fill="${INK}" d="M206 266c60-14 134-6 150 26-50-2-100 4-150 10z"/><path fill="#fff" opacity=".45" d="M88 284c0-140 204-150 214-10l-96-8v18z" clip-path="inset(0 60% 0 0)"/><circle cx="198" cy="176" r="9" fill="${INK}"/>`,
  Ceintures: c => `<circle cx="200" cy="240" r="98" fill="none" stroke="${c}" stroke-width="42"/><rect x="158" y="306" width="84" height="66" rx="10" fill="#fff" stroke="${INK}" stroke-width="12"/>${line('M200 339h34')}`,
};
export function illustration(p) {
  const [bg, tone] = TINTS[p.id % TINTS.length];
  const shape = SHAPES[p.family] || SHAPES.Sacs;
  return `<svg viewBox="0 0 400 460" aria-hidden="true" style="background:${bg}"><ellipse cx="200" cy="378" rx="130" ry="9" fill="${INK}" opacity=".13"/>${shape(tone)}</svg>`;
}
