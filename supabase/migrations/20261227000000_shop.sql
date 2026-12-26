-- Boutique : catalogue public, commandes visibles par l'administrateur seulement.

create table public.admins (user_id uuid primary key references auth.users (id) on delete cascade);

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;

create table public.settings (
  id int primary key default 1 check (id = 1),
  shop_open boolean not null default false,
  shipping_cents int check (shipping_cents >= 0),
  free_shipping_from_cents int check (free_shipping_from_cents >= 0),
  payment_fr text not null default '',
  payment_en text not null default '',
  contact_email text not null default '',
  phone text not null default '',
  legal_name text not null default '',
  legal_form text not null default '',
  address text not null default '',
  siret text not null default '',
  vat text not null default '',
  director text not null default '',
  mediator text not null default '',
  -- Pas de vente possible sans identité du vendeur, frais de port et consignes de paiement.
  constraint ready_to_open check (not shop_open or (
    shipping_cents is not null and payment_fr <> '' and contact_email <> ''
    and legal_name <> '' and address <> '' and siret <> ''))
);
insert into public.settings default values;

create table public.categories (
  id bigint generated always as identity primary key,
  slug text unique not null,
  name_fr text not null check (name_fr <> ''),
  name_en text not null default '',
  position int not null default 0
);
insert into public.categories (slug, name_fr, name_en, position) values
  ('vetements', 'Vêtements', 'Clothing', 1),
  ('sneakers', 'Sneakers', 'Sneakers', 2),
  ('accessoires', 'Accessoires', 'Accessories', 3);

create table public.products (
  id bigint generated always as identity primary key,
  slug text unique not null,
  category_id bigint not null references public.categories (id),
  brand text not null default '',
  name_fr text not null check (name_fr <> ''),
  name_en text not null default '',
  description_fr text not null default '',
  description_en text not null default '',
  price_cents int not null check (price_cents > 0),
  delivery text not null default 'express' check (delivery in ('express', 'on_order')),
  lead_min_days int not null default 10 check (lead_min_days > 0),
  lead_max_days int not null default 20,
  images text[] not null default '{}',
  published boolean not null default false,
  created_at timestamptz not null default now(),
  check (lead_max_days >= lead_min_days)
);
create index on public.products (category_id);

create table public.variants (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products (id) on delete cascade,
  size text not null check (size <> ''),
  stock int not null default 0 check (stock >= 0),
  position int not null default 0,
  unique (product_id, size)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  client_key uuid unique not null,
  number text unique not null,
  status text not null default 'new'
    check (status in ('new', 'paid', 'prepared', 'shipped', 'delivered', 'cancelled')),
  lang text not null check (lang in ('fr', 'en')),
  name text not null, email text not null, phone text not null,
  address text not null, address2 text not null default '',
  zip text not null, city text not null, note text not null default '',
  subtotal_cents int not null, shipping_cents int not null, total_cents int not null,
  created_at timestamptz not null default now()
);
create index on public.orders (created_at desc);
create index on public.orders (email, created_at);

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  variant_id bigint references public.variants (id) on delete set null,
  name text not null, size text not null, delivery text not null,
  lead_min_days int, lead_max_days int,
  price_cents int not null, qty int not null check (qty > 0)
);
create index on public.order_items (order_id);
create index on public.order_items (variant_id);

create table public.order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  status text not null,
  at timestamptz not null default now()
);
create index on public.order_events (order_id);

create table public.withdrawals (
  id bigint generated always as identity primary key,
  order_id uuid unique not null references public.orders (id) on delete cascade,
  name text not null, message text not null default '',
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

/* ---------- Droits ---------- */
alter table public.admins enable row level security;
alter table public.settings enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;
alter table public.withdrawals enable row level security;

revoke all on public.admins, public.settings, public.categories, public.products, public.variants,
  public.orders, public.order_items, public.order_events, public.withdrawals from anon, authenticated;
grant select on public.settings, public.categories, public.products, public.variants to anon, authenticated;
grant update on public.settings to authenticated;
grant insert, update, delete on public.categories, public.products, public.variants to authenticated;
grant select on public.orders, public.order_items, public.order_events, public.withdrawals to authenticated;
grant update (handled) on public.withdrawals to authenticated;

create policy "lecture publique" on public.settings for select using (true);
create policy "admin" on public.settings for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "lecture publique" on public.categories for select using (true);
create policy "admin" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "produits publiés" on public.products for select using (published);
create policy "admin" on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "tailles des produits publiés" on public.variants for select
  using (exists (select 1 from public.products p where p.id = product_id and p.published));
create policy "admin" on public.variants for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin" on public.orders for select to authenticated using (public.is_admin());
create policy "admin" on public.order_items for select to authenticated using (public.is_admin());
create policy "admin" on public.order_events for select to authenticated using (public.is_admin());
create policy "admin lit" on public.withdrawals for select to authenticated using (public.is_admin());
create policy "admin traite" on public.withdrawals for update to authenticated using (public.is_admin()) with check (public.is_admin());

/* ---------- Commande : appelée uniquement par l'Edge Function ---------- */
create function public.order_json(o public.orders) returns jsonb
language sql stable security definer set search_path = '' as $$
  select to_jsonb(o) - 'client_key' || jsonb_build_object('items', (
    select jsonb_agg(to_jsonb(i) - 'order_id' order by i.id) from public.order_items i where i.order_id = o.id))
$$;

create function public.place_order(p jsonb) returns jsonb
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

  insert into public.orders (client_key, number, lang, name, email, phone, address, address2, zip, city, note,
    subtotal_cents, shipping_cents, total_cents)
  values (v_key, 'VE-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)), v_lang,
    p->>'name', v_email, p->>'phone', p->>'address', coalesce(p->>'address2', ''), p->>'zip', p->>'city',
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
  v_shipping := case when v_subtotal >= s.free_shipping_from_cents then 0 else s.shipping_cents end;
  -- Le client doit payer exactement ce qu'il a vu à l'écran.
  if v_subtotal + v_shipping <> (p->>'expected_total_cents')::int then raise exception 'price_changed'; end if;

  update public.orders set subtotal_cents = v_subtotal, shipping_cents = v_shipping, total_cents = v_subtotal + v_shipping
    where id = o.id returning * into o;
  insert into public.order_events (order_id, status) values (o.id, 'new');
  return public.order_json(o) || '{"created": true}';
end $$;

create function public.request_withdrawal(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.orders; w public.withdrawals; v_created boolean;
begin
  select * into o from public.orders
    where number = upper(trim(p->>'number')) and email = lower(trim(p->>'email')) and status <> 'cancelled';
  if not found then raise exception 'order_not_found'; end if;
  insert into public.withdrawals (order_id, name, message) values (o.id, p->>'name', coalesce(p->>'message', ''))
    on conflict (order_id) do nothing returning * into w;
  v_created := found;
  if not v_created then select * into w from public.withdrawals where order_id = o.id; end if;
  return jsonb_build_object('created', v_created, 'number', o.number, 'email', o.email, 'lang', o.lang,
    'name', w.name, 'message', w.message, 'at', w.created_at);
end $$;

/* ---------- Actions de l'administrateur ---------- */
create function public.set_order_status(p_order uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  steps constant text[] := array['new', 'paid', 'prepared', 'shipped', 'delivered'];
  v_old text;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  select status into v_old from public.orders where id = p_order for update;
  if v_old is null then raise exception 'order_not_found'; end if;
  if p_status = 'cancelled' and v_old in ('new', 'paid', 'prepared') then
    update public.variants v set stock = v.stock + i.qty
      from public.order_items i where i.order_id = p_order and i.variant_id = v.id and i.delivery = 'express';
  -- Une étape en avant, ou une en arrière pour corriger une erreur.
  elsif abs(array_position(steps, p_status) - array_position(steps, v_old)) is distinct from 1 then
    raise exception 'invalid_transition';
  end if;
  update public.orders set status = p_status where id = p_order;
  insert into public.order_events (order_id, status) values (p_order, p_status);
end $$;

-- Exécutée avec les droits de l'appelant : ce sont les règles RLS ci-dessus qui protègent l'écriture.
create function public.save_product(p jsonb) returns bigint
language plpgsql security invoker set search_path = '' as $$
declare v_id bigint := (p->>'id')::bigint; v_slug text := p->>'slug'; r record; n int := 1;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if v_id is null then
    while exists (select 1 from public.products where slug = v_slug) loop
      n := n + 1; v_slug := (p->>'slug') || '-' || n;
    end loop;
    insert into public.products (slug, category_id, name_fr, price_cents)
      values (v_slug, (p->>'category_id')::bigint, p->>'name_fr', (p->>'price_cents')::int) returning id into v_id;
  end if;
  update public.products set
    category_id = (p->>'category_id')::bigint, brand = p->>'brand', name_fr = p->>'name_fr', name_en = p->>'name_en',
    description_fr = p->>'description_fr', description_en = p->>'description_en', price_cents = (p->>'price_cents')::int,
    delivery = p->>'delivery', lead_min_days = (p->>'lead_min_days')::int, lead_max_days = (p->>'lead_max_days')::int,
    images = array(select jsonb_array_elements_text(p->'images')), published = (p->>'published')::boolean
  where id = v_id;
  if not found then raise exception 'product_not_found'; end if;

  delete from public.variants where product_id = v_id
    and id not in (select (x->>'id')::bigint from jsonb_array_elements(p->'variants') x where x->>'id' is not null);
  for r in select x.value as x, x.ordinality::int as pos from jsonb_array_elements(p->'variants') with ordinality x loop
    if r.x->>'id' is null then
      insert into public.variants (product_id, size, stock, position)
        values (v_id, r.x->>'size', (r.x->>'stock')::int, r.pos);
    else
      -- On applique l'écart saisi, pour ne pas effacer une vente arrivée pendant la modification.
      update public.variants set size = r.x->>'size', position = r.pos,
        stock = greatest(0, stock + (r.x->>'stock')::int - (r.x->>'stock_before')::int)
      where id = (r.x->>'id')::bigint and product_id = v_id;
    end if;
  end loop;
  return v_id;
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.set_order_status(uuid, text), public.save_product(jsonb) to authenticated;
grant execute on function public.place_order(jsonb), public.request_withdrawal(jsonb) to service_role;

/* ---------- Photos ---------- */
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('products', 'products', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);
create policy "photos : lecture admin" on storage.objects for select to authenticated using (bucket_id = 'products' and public.is_admin());
create policy "photos : ajout admin" on storage.objects for insert to authenticated with check (bucket_id = 'products' and public.is_admin());
create policy "photos : suppression admin" on storage.objects for delete to authenticated using (bucket_id = 'products' and public.is_admin());
