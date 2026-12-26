import { html, trusted } from './html.js';
// Dessin affiché tant qu'un produit n'a pas de photo. Le V du logo signe chaque pièce.
const TONES = [
  { bg: '#f6f1e8', main: '#141210', shade: '#322d26', trim: '#dcc7a6', mark: '#ffffff' },
  { bg: '#dcc7a6', main: '#ffffff', shade: '#ece5d9', trim: '#141210', mark: '#141210' },
  { bg: '#ece3d3', main: '#b99768', shade: '#9a7a4e', trim: '#141210', mark: '#ffffff' },
  { bg: '#e6e4e0', main: '#f3e9d7', shade: '#dccfb6', trim: '#141210', mark: '#141210' },
];
const p = (fill, d) => `<path fill="${fill}" d="${d}"/>`;
const line = (stroke, d, w = 4) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const mark = (c, x, y, h) => { const w = h * .34, s = h * .36; return p(c, `M${x} ${y}h${w}l${s * .72} ${h * .62}l${s * .72} ${-h * .62}h${w}l${-s - w * .22} ${h}h${-w * .98}z`); };
const sole = t => p(t.trim, 'M46 306c14 6 34 8 60 8h226c16 0 24 8 22 20-2 13-12 20-28 20H78c-22 0-34-16-32-48z') + line(t.bg, 'M56 334h288', 3);
const SHAPES = {
  tshirt: t => p(t.main, 'M150 98 82 128c-10 5-17 12-21 23l-23 62 50 22 22-38c3 40 2 104-2 160 60 12 124 12 184 0-4-56-5-120-2-160l22 38 50-22-23-62c-4-11-11-18-21-23l-68-30c-20 22-80 22-100 0z') + p(t.shade, 'M290 197c-6 44-2 104 2 160-22 4-46 7-70 8 42-50 60-104 68-168zM110 197l10-26 6 62-14 36c0-26 0-50-2-72z')
    + line(t.trim, 'M150 98c20 22 80 22 100 0', 9) + mark(t.mark, 232, 150, 26),
  hoodie: t => p(t.main, 'M142 124 92 148c-12 6-19 15-22 28L40 338l44 10 26-104c2 40 1 84-1 124h182c-2-40-3-84-1-124l26 104 44-10-30-162c-3-13-10-22-22-28l-50-24z') + p(t.shade, 'M109 352h182v18H109zM40 330l4-18 46 10-6 26zM360 330l-4-18-46 10 6 26zM146 268h108l18 58H128z')
    + p(t.shade, 'M140 126c-8-66 128-66 120 0-6 38-40 56-60 62-20-6-54-24-60-62z') + p(t.bg, 'M160 122c4-34 76-34 80 0-6 24-24 36-40 44-16-8-34-20-40-44z') + line(t.trim, 'M182 180v52M218 180v44', 5) + mark(t.mark, 246, 200, 24),
  pants: t => p(t.main, 'M134 84h132c10 86 18 188 20 300h-66l-18-196h-4l-18 196h-66c2-112 10-214 20-300z') + p(t.shade, 'M266 84c10 86 18 188 20 300h-28c2-120-4-210-12-300zM200 118h4v72h-6l-2-6z')
    + p(t.trim, 'M133 84h134l3 22H130z') + line(t.shade, 'M142 120c4 22 14 32 30 36M258 120c-4 22-14 32-30 36') + mark(t.mark, 142, 190, 24),
  shoe: t => sole(t) + p(t.main, 'M46 310c-2-38 0-74 8-104 3-10 13-12 21-7 20 12 42 11 60-3 8-6 17-5 23 3 26 34 62 54 112 63 46 8 82 18 84 52H106c-26 0-46-1-60-4z')
    + p(t.shade, 'M282 264c44 8 71 20 72 50h-96c-2-24 6-42 24-50zM46 310c-2-38 0-74 8-104 2-6 7-9 12-9 14 40 14 80 10 116-12 0-22-1-30-3z') + p(t.trim, 'M75 199c20 12 42 11 60-3 4-3 9-4 14-3-12 28-50 34-82 4z')
    + line(t.mark, 'M160 230l26-20M184 248l24-20M210 262l22-20M238 272l18-20', 6) + mark(t.mark, 116, 250, 42),
  high: t => sole(t) + p(t.main, 'M46 310c-4-62-2-122 6-180 1-8 6-12 14-12h78c9 0 14 5 15 13l9 71c20 34 58 52 102 60 46 8 82 18 84 52H106c-26 0-46-1-60-4z')
    + p(t.shade, 'M282 264c44 8 71 20 72 50h-96c-2-24 6-42 24-50zM46 310c-4-62-2-122 6-180h22c2 64 4 124 2 183-12 0-22-1-30-3z') + p(t.trim, 'M66 118h78c9 0 14 5 15 13l2 15H50l2-16c1-8 6-12 14-12z')
    + line(t.mark, 'M142 166h34M146 194h36M160 224l28-16M184 246l24-20M210 262l22-20M238 272l18-20', 6) + mark(t.mark, 104, 232, 46),
  bag: t => line(t.trim, 'M136 182c0-118 128-118 128 0', 13) + p(t.main, 'M84 172h232c8 0 13 5 14 13l18 172c1 11-5 17-16 17H68c-11 0-17-6-16-17l18-172c1-8 6-13 14-13z') + p(t.shade, 'M70 185c1-8 6-13 14-13h232c8 0 13 5 14 13l5 44c-90 26-180 26-270 0z')
    + p(t.trim, 'M186 236h28v30h-28z') + mark(t.mark, 160, 294, 50),
  cap: t => p(t.trim, 'M196 268c62-22 150-12 172 28 4 8-2 14-10 12-52-12-108-10-160 0z') + p(t.main, 'M66 292c-6-104 46-168 124-168 80 0 126 60 124 148-46-6-88-2-122 8-40 12-84 16-126 12z') + p(t.shade, 'M66 292c-6-104 46-168 124-168-46 34-62 92-58 165-22 4-44 5-66 3z')
    + line(t.shade, 'M190 124c26 34 36 90 32 146') + `<ellipse cx="190" cy="123" rx="13" ry="6" fill="${t.trim}"/>` + mark(t.mark, 158, 192, 44),
};
const BY_CATEGORY = { vetements: 'tshirt', sneakers: 'shoe', accessoires: 'bag' };
export function illustration({ id = 0, tone = id, shape, category }) {
  const t = TONES[tone % TONES.length];
  return html`<svg viewBox="0 0 400 460" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="background:${t.bg}">${trusted(SHAPES[shape || BY_CATEGORY[category] || 'bag'](t))}</svg>`;
}
