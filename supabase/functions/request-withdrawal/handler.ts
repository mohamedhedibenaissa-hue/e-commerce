import { checkCaptcha, email, esc, layout, Refusal, rpc, sendMail, serve, settings, text, type Env } from '../_shared/server.ts';

export const requestWithdrawal = (req: Request, env: Env) => serve(req, async body => {
  if (body.website) throw new Refusal('invalid');
  const input = { name: text(body, 'name', 120), email: email(body), number: text(body, 'number', 20), message: text(body, 'message', 1000, false) };
  await checkCaptcha(env, body.captcha);
  const w = await rpc(env, 'request_withdrawal', input);
  let mailed = false;
  if (w.created) {
    try {
      const s = await settings(env), en = w.lang === 'en';
      const at = new Date(w.at).toLocaleString(en ? 'en-GB' : 'fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'long', timeStyle: 'short' });
      const content = `<p>${en ? 'Order' : 'Commande'} : ${esc(w.number)}<br>${en ? 'Name' : 'Nom'} : ${esc(w.name)}<br>${en ? 'Received on' : 'Reçue le'} : ${at}${w.message ? `<br>Message : ${esc(w.message)}` : ''}</p>`;
      [mailed] = await Promise.all([
        sendMail(env, { to: w.email, reply_to: s.contact_email, subject: `${en ? 'Withdrawal received' : 'Rétractation reçue'} : ${w.number}`,
          html: layout(en ? 'We have received your withdrawal' : 'Nous avons bien reçu votre rétractation', `${content}
<p>${en ? 'Keep this email as proof. We will contact you about the return and refund.' : 'Conservez cet e-mail comme preuve. Nous vous recontactons pour le retour et le remboursement.'}</p>`) }),
        sendMail(env, { to: s.contact_email, reply_to: w.email, subject: `Rétractation : ${w.number}`, html: layout('Demande de rétractation', content) }),
      ]);
    } catch { console.error('e-mails de rétractation non envoyés'); }
  }
  return { number: w.number, at: w.at, mailed };
});
