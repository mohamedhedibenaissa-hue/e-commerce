// Flacon illustré affiché tant qu'un produit n'a pas de photo.
const TINTS = {
  'Hespéridé': ['#eef3b0', '#c6d420'], Floral: ['#f8d6e2', '#e0668f'], 'Boisé': ['#dfe0cf', '#6f7a45'],
  'Ambré': ['#fbdcb8', '#e08a2c'], Aromatique: ['#cfe8e2', '#2f9583'], Gourmand: ['#e9d5cb', '#99563a'],
};
const BODIES = [
  '<rect x="105" y="150" width="190" height="230" rx="14"/>',
  '<circle cx="200" cy="268" r="115"/>',
  '<path d="M150 150h100l45 70v146a14 14 0 0 1-14 14H119a14 14 0 0 1-14-14V220z"/>',
  '<rect x="135" y="140" width="130" height="240" rx="62"/>',
];
export function bottle(p) {
  const [bg, tone] = TINTS[p.family] || TINTS.Floral;
  const body = BODIES[p.id % BODIES.length], k = `b${p.id}`;
  return `<svg class="bottle" viewBox="0 0 400 460" aria-hidden="true" style="background:${bg}">
<clipPath id="${k}">${body}</clipPath>
<ellipse cx="200" cy="386" rx="120" ry="10" fill="#2b1233" opacity=".14"/>
<rect x="168" y="66" width="64" height="66" rx="${p.id % 3 * 12}" fill="#2b1233"/>
<rect x="182" y="130" width="36" height="26" fill="#fff" opacity=".85"/>
<g fill="#fff" opacity=".65">${body}</g>
<g clip-path="url(#${k})"><rect x="80" y="${200 + p.id % 5 * 14}" width="240" height="190" fill="${tone}"/>
<rect x="128" y="130" width="16" height="260" fill="#fff" opacity=".35"/></g>
</svg>`;
}
