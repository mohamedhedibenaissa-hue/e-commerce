class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const escape = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const show = v => v instanceof Safe ? v.s : Array.isArray(v) ? v.map(show).join('') : v == null || v === false ? '' : escape(v);
/** Gabarit HTML : toute valeur insérée est échappée, sauf si elle vient elle-même de html``. */
export const html = (parts, ...values) => new Safe(parts.reduce((out, p, i) => out + show(values[i - 1]) + p));
export const trusted = s => new Safe(s);
