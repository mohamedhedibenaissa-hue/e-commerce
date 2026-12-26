import { html, trusted } from './html.js';
// Dessin affiché tant qu'un produit n'a pas de photo.
const INK = '#12183a';
const TONES = [['#eef1f7', '#ff5a1f'], ['#e4e9f5', '#5671c9'], ['#f3f0ee', '#a9b8e4']];
const line = d => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
const SHAPES = {
  tshirt: c => `<path fill="${c}" d="M145 110 70 150l28 72 36-16v154h132V206l36 16 28-72-75-40c-14 26-96 26-110 0z"/>${line('M145 110c14 26 96 26 110 0')}`,
  hoodie: c => `<path fill="${c}" d="M142 128 84 166 62 330h42l26-96v126h140V234l26 96h42l-22-164-58-38z"/><path fill="${INK}" d="M142 130c-6-62 122-62 116 0-22 38-94 38-116 0z"/>${line('M182 160v44M218 160v44')}`,
  pants: c => `<path fill="${c}" d="M138 96h124l22 278h-62l-22-168-22 168h-62z"/><path fill="${INK}" d="M138 96h124l2 24H136z"/>${line('M200 122v50')}`,
  shoe: c => `<path fill="${c}" d="M62 312v-92c24 18 60 16 78-10l78 52c40 12 122 4 122 50z"/><path fill="#fff" stroke="${INK}" stroke-width="5" d="M62 312h278v14a18 18 0 0 1-18 18H80a18 18 0 0 1-18-18z"/><path fill="${INK}" d="M62 220c24 18 60 16 78-10l12 8c-20 32-62 38-90 24z"/>${line('M178 252l18-20M204 268l18-20M230 280l14-20')}`,
  high: c => `<path fill="${c}" d="M62 312V136h96l14 100 52 28c44 10 116 6 116 48z"/><path fill="#fff" stroke="${INK}" stroke-width="5" d="M62 312h278v14a18 18 0 0 1-18 18H80a18 18 0 0 1-18-18z"/><path fill="${INK}" d="M62 136h96l3 24H62z"/>${line('M142 184h36M146 214h38M176 250l20-18M206 268l18-20')}`,
  bag: c => `${line('M142 190c0-110 116-110 116 0')}<path fill="${c}" d="M92 180h216l18 180H74z"/><path fill="${INK}" d="M88 220h224l3 26H85z"/>`,
  cap: c => `<path fill="${c}" d="M88 284c0-140 204-150 214-10z"/><path fill="${INK}" d="M206 266c60-14 134-6 150 26-50-2-100 4-150 10z"/><circle cx="198" cy="176" r="9" fill="${INK}"/>`,
};
const BY_CATEGORY = { vetements: 'tshirt', sneakers: 'shoe', accessoires: 'bag' };
export function illustration({ id = 0, shape, category }) {
  const [bg, tone] = TONES[id % TONES.length];
  return html`<svg viewBox="0 0 400 460" aria-hidden="true" style="background:${bg}">${trusted(SHAPES[shape || BY_CATEGORY[category] || 'bag'](tone))}</svg>`;
}
