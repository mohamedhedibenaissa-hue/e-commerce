-- Les Edge Functions lisent les réglages pour envoyer les e-mails. Les nouveaux projets Supabase ne donnent plus ce droit d'office.
grant select on public.settings to service_role;
