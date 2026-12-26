-- Numéro WhatsApp de la boutique, au format international sans signe (33612345678). Vide : la commande ne passe pas par WhatsApp.
alter table public.settings add column whatsapp text not null default '' check (whatsapp ~ '^([1-9][0-9]{7,14})?$');
