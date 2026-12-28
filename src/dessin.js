import { html, trusted } from './html.js';
// Visuels de l'album : cinq silhouettes dessinées pour Twotwo, aux couleurs de chaque référence. Ni photo, ni logo, ni signe de marque : pas de virgule, pas de bandes parallèles.
// Le nom Twotwo est derrière la chaussure, jamais dessus : le site montre ces paires, il ne les fabrique pas.
const p = (fill, d, more = '') => `<path fill="${fill}" d="${d}"${more}/>`;
const line = (stroke, d, w = 3, more = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${more}/>`;
const seam = d => line('#000', d, 1.4, ' stroke-dasharray="4 3" opacity=".28"');
const laces = (c, rows) => rows.map(([x, y, a, b]) => line('#000', `M${x} ${y + 2}l${a} ${b}`, 7, ' opacity=".18"') + line(c, `M${x} ${y}l${a} ${b}`, 6)).join('');

const SHAPES = {
  // Basket de terrain, basse, semelle cuvette.
  court: ([a, b, c, s, o]) => p(b, 'M136 196c6-14 24-22 38-18l22 32-34 20z')
    + p(a, 'M50 322c-5-34-6-72 0-104 2-12 12-17 23-13 21 8 42 6 62-7 8-5 17-3 22 5 22 32 58 50 104 58 50 8 92 20 98 61z')
    + p(b, 'M276 263c46 8 78 22 83 59h-92c-7-24-5-46 9-59zM50 322c-5-34-6-72 0-104 2-9 8-14 16-14 16 32 30 74 32 118z')
    + p(b, 'M150 203c4-3 9-2 13 3 24 30 58 47 98 55l-10 20c-44-8-82-28-108-62z') + p(c, 'M66 205c22 9 46 7 68-7l8 8c-22 19-54 23-78 12z')
    + seam('M272 270c-10 14-12 32-7 50M104 318c-3-42-16-80-32-108M145 222c26 32 62 52 104 60') + [[300, 284], [314, 288], [328, 294], [306, 298], [320, 302]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" opacity=".35"/>`).join('')
    + laces(c, [[158, 222, 22, -20], [180, 240, 22, -20], [204, 256, 20, -20], [230, 267, 17, -18]])
    + p(s, 'M44 316h318c5 0 7 4 6 9l-4 19H48l-6-19c-1-5-1-9 2-9z') + p(o, 'M47 341h318l-2 9c-1 4-4 6-8 6H58c-5 0-8-2-9-6z') + seam('M52 325h306'),
  // Basket fine, semelle basse.
  slim: ([a, b, c, s, o]) => p(b, 'M140 212c4-14 20-22 34-18l24 32-32 18z')
    + p(a, 'M48 330c-6-30-6-62 2-94 3-10 12-13 22-9 22 9 46 6 66-7 7-5 15-3 20 4 24 34 62 48 110 56 48 8 92 16 100 50z')
    + p(b, 'M286 283c40 6 76 16 82 47h-78c-14-14-16-32-4-47zM48 330c-6-30-6-62 2-94 2-7 7-10 13-10 14 34 24 68 24 104z')
    + p(c, 'M70 228c22 8 46 5 68-8l7 7c-22 18-52 22-76 12z') + p(b, 'M152 226c4-3 8-2 12 2 26 30 64 44 108 52l-8 16c-48-8-88-24-116-56z')
    + seam('M280 290c-8 12-6 28 4 38M94 328c0-36-10-68-24-98M152 244c28 30 66 46 110 54')
    + laces(c, [[162, 242, 22, -18], [186, 258, 22, -18], [212, 270, 20, -17], [240, 279, 17, -15]])
    + p(s, 'M42 326h324c5 0 7 3 6 7l-3 12H46l-5-12c-1-4-1-7 1-7z') + p(o, 'M45 343h325l-2 6c-1 4-4 5-8 5H56c-5 0-8-2-9-5z'),
  // Running rétro : mesh, renforts superposés, semelle épaisse découpée.
  runner: ([a, b, c, s, o]) => p(b, 'M136 188c2-18 22-28 38-22l26 38-34 22z')
    + p(a, 'M52 306c-8-32-8-66 0-102 3-12 13-16 24-11 20 9 38 6 56-9 8-6 18-5 24 4 22 36 56 58 104 68 50 11 94 22 102 56z')
    + line('#000', 'M180 246l34 50M196 254l30 44M212 262l28 38M228 268l24 32M164 238l36 56', 1.6, ' opacity=".16"')
    + p(b, 'M52 306c-8-32-8-66 0-102 2-9 9-14 17-13 8 34 26 60 62 74 34 14 58 26 70 45z') + p(b, 'M270 258c50 10 86 22 92 54H232c30-10 44-28 38-54z')
    + p(c, 'M52 306c-2-8-3-16-4-24 50 8 96 10 140 6 10 0 16 8 16 22z') + p(b, 'M144 186c5-4 11-3 15 3 24 38 58 58 104 68l-8 18c-50-10-90-34-118-74z')
    + p(c, 'M74 193c20 9 40 6 58-9l9 8c-20 20-46 26-68 16z') + seam('M76 212c10 28 30 48 60 60M262 266c4 18-6 34-26 44M142 206c28 38 66 60 110 70')
    + laces(c, [[152, 208, 23, -20], [172, 230, 23, -21], [196, 248, 22, -21], [224, 261, 19, -20]])
    + p(s, 'M42 300c30 8 62 4 96 6 74 4 150 2 220-2 10 0 14 6 12 16-3 14-14 24-32 24H70c-24 0-36-18-28-44z') + p(c, 'M62 322c14-10 44-10 58 0 4 4 2 10-4 10H66c-6 0-8-6-4-10z') + line('#000', 'M140 324c40 8 90 8 140 0', 2, ' opacity=".2"')
    + p(o, 'M52 338h308c-5 10-13 16-26 16h-32l-6-6-8 6h-30l-6-6-8 6h-30l-6-6-8 6h-30l-6-6-8 6h-30l-6-6-8 6H76c-12 0-20-6-24-16z'),
  // Running de course : tige fine, mousse très haute, pointe relevée.
  racer: ([a, b, c, s, o]) => p(b, 'M130 190c4-14 22-20 34-14l26 34-34 18z')
    + p(a, 'M56 292c-10-24-14-58-10-88 1-10 10-14 19-9 20 10 42 8 62-6 8-5 16-3 22 5 26 34 66 54 116 64 48 10 86 16 100 38z')
    + line(b, 'M96 224c10 24 14 44 14 66M120 226c10 22 16 42 18 64M196 250l-12 42M222 260l-12 32M248 268l-10 24M274 274l-8 20', 5, ' opacity=".6"')
    + p(b, 'M56 292c-10-24-14-58-10-88 1-7 6-11 12-11 12 30 22 62 26 99zM318 268c24 6 40 14 47 28h-62z') + p(c, 'M65 195c20 10 42 8 62-6l8 8c-22 18-50 22-72 12z')
    + laces(c, [[148, 214, 22, -18], [170, 233, 22, -18], [196, 247, 20, -18], [224, 258, 17, -16]])
    + p(s, 'M38 284c26 10 56 2 92 4 80 6 160 14 238-6 8-1 10 5 6 13-14 30-44 45-86 48H84c-34 0-54-24-46-59z') + p(c, 'M44 306c80 26 210 30 322 0-3 6-7 11-11 15-94 22-214 22-306-2z') + line('#000', 'M66 332c70 10 160 10 236 2', 2, ' opacity=".18"')
    + p(o, 'M62 338c70 8 170 8 262-4-12 10-26 16-44 18H92c-12 0-22-4-30-14z'),
  // Montante.
  mid: ([a, b, c, s, o]) => p(b, 'M138 120c8-10 24-12 34-6l22 84-32 18z')
    + p(a, 'M52 318c-8-60-8-120 0-184 1-10 8-15 18-14 22 3 44 2 64-4 9-2 15 2 17 11l12 62c18 36 56 54 104 63 50 9 88 22 96 66z')
    + p(b, 'M52 318c-4-28-6-58-6-88 28 6 46 36 50 88zM276 254c48 8 80 24 87 64h-94c-10-24-8-48 7-64z') + p(b, 'M128 126l22-4 14 68c18 34 54 52 102 61l-10 20c-54-10-94-34-114-74z')
    + p(c, 'M52 134c1-10 8-15 18-14 22 3 44 2 64-4l5 22c-28 8-58 9-88 5z') + seam('M100 316c-4-46-20-78-48-92M272 262c-10 16-12 34-6 52M52 152c30 4 60 2 90-6M146 196c22 40 60 64 106 74')
    + laces(c, [[140, 154, 24, -8], [145, 176, 24, -10], [152, 198, 24, -14], [168, 218, 23, -18], [190, 236, 22, -20], [216, 250, 20, -20]])
    + p(s, 'M44 312h318c5 0 7 4 6 9l-4 21H48l-6-21c-1-5-1-9 2-9z') + p(o, 'M47 340h318l-2 10c-1 4-4 6-8 6H58c-5 0-8-2-9-6z') + seam('M52 322h306'),
};
// Fond clair ou beige selon la chaussure, pour qu'elle se détache toujours.
const GROUNDS = [['#f6f1e8', '#dcc7a6'], ['#dcc7a6', '#f6f1e8'], ['#000000', '#dcc7a6']];
const light = hex => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; };
export const ground = tones => { const l = (light(tones[0]) + light(tones[3])) / 2; return GROUNDS[l > .82 ? 2 : l > .45 ? 0 : 1]; };

export function drawing(shape, tones) {
  const [back, word] = ground(tones);
  return html`<svg class="dessin" viewBox="0 0 400 460" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="background:${back}">${trusted(
    `<g fill="${word}" font-size="112" font-weight="800"><text x="24" y="170" textLength="206" lengthAdjust="spacingAndGlyphs" style="font-stretch:125%;letter-spacing:-.045em">Two</text><text x="232" y="170" textLength="144" lengthAdjust="spacingAndGlyphs" style="font-stretch:75%;letter-spacing:-.03em">two</text></g>`
    + `<ellipse cx="206" cy="357" rx="166" ry="9" opacity=".22"/>` + SHAPES[shape](tones))}</svg>`;
}
