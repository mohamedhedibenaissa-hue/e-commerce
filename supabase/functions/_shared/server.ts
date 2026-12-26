export type Env = (key: string) => string | undefined;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const KNOWN = ['shop_closed', 'rate_limited', 'unavailable', 'invalid', 'out_of_stock', 'price_changed', 'order_not_found', 'captcha'];

export class Refusal extends Error {
  detail?: string;
  constructor(code: string, detail?: string) { super(code); this.detail = detail; }
}
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

/** Enveloppe commune : CORS, taille du corps, erreurs connues renvoyées sous forme de code. */
export async function serve(req: Request, work: (body: Record<string, unknown>) => Promise<unknown>) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return json(405, { error: 'invalid' });
  try {
    const raw = await req.text();
    if (raw.length > 20_000) return json(413, { error: 'invalid' });
    let body;
    try { body = JSON.parse(raw); } catch { throw new Refusal('invalid'); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Refusal('invalid');
    return json(200, await work(body));
  } catch (e) {
    if (e instanceof Refusal) return json(400, { error: e.message, detail: e.detail });
    console.error(e instanceof Error ? e.message : 'erreur inconnue');
    return json(500, { error: 'server' });
  }
}

export function text(body: Record<string, unknown>, key: string, max: number, required = true) {
  const value = typeof body[key] === 'string' ? (body[key] as string).trim() : '';
  if (value.length > max || (required && !value)) throw new Refusal('invalid', key);
  return value;
}
export function email(body: Record<string, unknown>) {
  const value = text(body, 'email', 200);
  if (!/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(value)) throw new Refusal('invalid', 'email');
  return value.toLowerCase();
}

function database(env: Env) {
  const secrets = env('SUPABASE_SECRET_KEYS');
  const key = env('SUPABASE_SERVICE_ROLE_KEY') || (secrets && JSON.parse(secrets).default);
  if (!key) throw new Error('clé de service absente');
  const headers: Record<string, string> = { apikey: key, 'Content-Type': 'application/json' };
  if (key.startsWith('ey')) headers.Authorization = `Bearer ${key}`;
  return { base: `${env('SUPABASE_URL')}/rest/v1`, headers };
}
export async function rpc(env: Env, name: string, p: unknown) {
  const { base, headers } = database(env);
  const res = await fetch(`${base}/rpc/${name}`, { method: 'POST', headers, body: JSON.stringify({ p }) });
  const data = await res.json();
  if (res.ok) return data;
  if (KNOWN.includes(data.message)) throw new Refusal(data.message, data.details ?? undefined);
  throw new Error(`${name} : ${data.code}`);
}
export async function settings(env: Env) {
  const { base, headers } = database(env);
  const res = await fetch(`${base}/settings?select=*`, { headers });
  if (!res.ok) throw new Error('réglages illisibles');
  return (await res.json())[0];
}

export async function checkCaptcha(env: Env, token: unknown) {
  const secret = env('TURNSTILE_SECRET_KEY');
  if (!secret) return;
  if (typeof token !== 'string' || !token) throw new Refusal('captcha');
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST', body: new URLSearchParams({ secret, response: token }) });
  if (!(await res.json()).success) throw new Refusal('captcha');
}

export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const euros = (cents: number, lang: string) =>
  new Intl.NumberFormat(lang === 'en' ? 'en-IE' : 'fr-FR', { style: 'currency', currency: 'EUR' }).format(cents / 100);
export const layout = (title: string, body: string) => `<div style="background:#eef1f7;padding:24px;font-family:Arial,sans-serif;color:#12183a;line-height:1.5">
<div style="max-width:560px;margin:auto;background:#fff;padding:32px"><p style="font-size:22px;font-weight:bold;margin:0 0 24px">Allant</p>
<h1 style="font-size:22px;margin:0 0 16px">${title}</h1>${body}</div></div>`;

/** Un e-mail qui échoue ne doit jamais faire échouer une commande déjà enregistrée. */
export async function sendMail(env: Env, mail: { to: string; subject: string; html: string; reply_to?: string }) {
  const key = env('RESEND_API_KEY'), from = env('EMAIL_FROM');
  if (!key || !from || !mail.to) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, ...mail }) });
    if (!res.ok) console.error(`e-mail refusé : ${res.status}`);
    return res.ok;
  } catch { console.error('e-mail non envoyé'); return false; }
}
