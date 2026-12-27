export const NO_BASE = !!import.meta.env.VITE_SANS_BASE;
export const DEMO = !NO_BASE && !import.meta.env.VITE_SUPABASE_URL;
export const api = import.meta.env.VITE_SANS_BASE ? await import('./static.js') : import.meta.env.VITE_SUPABASE_URL ? await import('./supabase.js') : await import('./demo.js');

let cache;
/** Catalogue gardé une minute en mémoire, pour des changements de page immédiats. */
export async function catalogue(fresh = false) {
  if (fresh || !cache || Date.now() - cache.at > 60_000) cache = { at: Date.now(), data: await api.catalogue() };
  return cache.data;
}
export const forget = () => { cache = null; };
