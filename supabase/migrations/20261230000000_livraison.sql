-- Livraison en point relais, en France et dans l'Union européenne ; offerte dès le seuil en France seulement.
alter table public.orders
  add column country text not null default 'FR' check (country in ('FR', 'AT', 'BE', 'BG', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'GR', 'HR', 'HU',
    'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK')),
  add column relay text not null default '';
alter table public.products alter column lead_max_days set default 15;

-- Mêmes réglages que le site sans base (src/api/static.js et src/articles.js). Ils se changent ensuite dans /admin > Réglages.
update public.settings set shipping_cents = coalesce(shipping_cents, 1000), free_shipping_from_cents = coalesce(free_shipping_from_cents, 10000),
  whatsapp = case when whatsapp = '' then '33666314484' else whatsapp end;

create or replace function public.place_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s public.settings; o public.orders; r record;
  v_email text := lower(p->>'email'); v_key uuid := (p->>'client_key')::uuid;
  v_subtotal int := 0; v_shipping int; v_lang text := p->>'lang'; v_lines int := 0;
begin
  -- Un même envoi répété (double clic, réseau coupé) ne crée qu'une commande.
  perform pg_advisory_xact_lock(hashtextextended(v_key::text, 0));
  select * into o from public.orders where client_key = v_key;
  if found then return public.order_json(o) || '{"created": false}'; end if;

  select * into s from public.settings;
  if not s.shop_open then raise exception 'shop_closed'; end if;

  perform pg_advisory_xact_lock(hashtextextended(v_email, 1));
  if (select count(*) from public.orders where email = v_email and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'rate_limited';
  end if;

  insert into public.orders (client_key, number, lang, name, email, phone, address, address2, zip, city, country, relay, note,
    subtotal_cents, shipping_cents, total_cents)
  values (v_key, 'TT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)), v_lang,
    p->>'name', v_email, p->>'phone', p->>'address', coalesce(p->>'address2', ''), p->>'zip', p->>'city',
    coalesce(p->>'country', 'FR'), coalesce(p->>'relay', ''),
    coalesce(p->>'note', ''), 0, 0, 0)
  returning * into o;

  -- Verrouillage dans un ordre fixe : pas d'interblocage entre deux commandes simultanées.
  for r in
    select v.id, v.size, v.stock, q.qty, pr.published, pr.delivery, pr.price_cents, pr.lead_min_days, pr.lead_max_days,
      case when v_lang = 'en' and pr.name_en <> '' then pr.name_en else pr.name_fr end as name
    from (select (i->>'variant_id')::bigint as variant_id, sum((i->>'qty')::int) as qty
          from jsonb_array_elements(p->'items') i group by 1) q
    join public.variants v on v.id = q.variant_id
    join public.products pr on pr.id = v.product_id
    order by v.id for update of v
  loop
    if not r.published then raise exception 'unavailable'; end if;
    if r.qty not between 1 and 10 then raise exception 'invalid'; end if;
    if r.delivery = 'express' then
      if r.stock < r.qty then raise exception 'out_of_stock' using detail = r.name || ' (' || r.size || ')'; end if;
      update public.variants set stock = stock - r.qty where id = r.id;
    end if;
    insert into public.order_items (order_id, variant_id, name, size, delivery, lead_min_days, lead_max_days, price_cents, qty)
    values (o.id, r.id, r.name, r.size, r.delivery,
      case when r.delivery = 'on_order' then r.lead_min_days end,
      case when r.delivery = 'on_order' then r.lead_max_days end, r.price_cents, r.qty);
    v_subtotal := v_subtotal + r.price_cents * r.qty;
    v_lines := v_lines + 1;
  end loop;

  if v_lines = 0 or v_lines <> (select count(distinct i->>'variant_id') from jsonb_array_elements(p->'items') i) then
    raise exception 'unavailable';
  end if;
  -- La livraison offerte ne vaut que pour la France.
  v_shipping := case when o.country = 'FR' and v_subtotal >= s.free_shipping_from_cents then 0 else s.shipping_cents end;
  -- Le client doit payer exactement ce qu'il a vu à l'écran.
  if v_subtotal + v_shipping <> (p->>'expected_total_cents')::int then raise exception 'price_changed'; end if;

  update public.orders set subtotal_cents = v_subtotal, shipping_cents = v_shipping, total_cents = v_subtotal + v_shipping
    where id = o.id returning * into o;
  insert into public.order_events (order_id, status) values (o.id, 'new');
  return public.order_json(o) || '{"created": true}';
end $$;
