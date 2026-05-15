create extension if not exists pgcrypto;
create extension if not exists pg_cron;
create extension if not exists pg_net;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, is_admin)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'role', '') = 'admin'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and is_admin = true
  )
  or coalesce(auth.jwt() -> 'user_metadata' ->> 'role', '') = 'admin';
$$;

create table public.affiliate_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  source_type text not null check (source_type in ('mercado_livre', 'generic')),
  site_code text,
  affiliate_id text,
  affiliate_tool_id text,
  affiliate_url_pattern text,
  is_active boolean not null default true,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  source_id uuid references public.affiliate_sources(id) on delete set null,
  source_category_id text,
  parent_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  description text,
  image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.affiliate_sources(id) on delete restrict,
  category_id uuid references public.categories(id) on delete set null,
  source_product_id text not null,
  slug text not null unique,
  title text not null,
  description text,
  price numeric(12, 2),
  original_price numeric(12, 2),
  currency text not null default 'BRL',
  thumbnail_url text,
  source_url text not null,
  permalink text,
  affiliate_url text not null,
  is_full boolean not null default false,
  delivery_days_min integer,
  delivery_days_max integer,
  available_quantity integer,
  sold_quantity integer,
  status text not null default 'draft' check (status in ('draft', 'active', 'inactive', 'archived')),
  source_status text,
  quality_status text not null default 'pending' check (quality_status in ('pending', 'approved', 'warning', 'blocked')),
  quality_score integer not null default 0 check (quality_score between 0 and 100),
  metadata jsonb not null default '{}'::jsonb,
  first_seen_at timestamptz not null default now(),
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_id, source_product_id)
);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.product_specs (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,
  value text not null,
  source_key text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.scheduler_configs (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.affiliate_sources(id) on delete cascade,
  name text not null,
  query text not null,
  source_category_id text,
  min_price numeric(12, 2),
  max_price numeric(12, 2),
  interval_minutes integer not null default 360 check (interval_minutes >= 15),
  max_items integer not null default 24 check (max_items between 1 and 200),
  auto_activate boolean not null default false,
  is_active boolean not null default true,
  last_run_at timestamptz,
  next_run_at timestamptz not null default now(),
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.scrape_runs (
  id uuid primary key default gen_random_uuid(),
  scheduler_id uuid references public.scheduler_configs(id) on delete set null,
  source_id uuid references public.affiliate_sources(id) on delete set null,
  run_type text not null check (run_type in ('manual_import', 'scheduled_search', 'refresh', 'quality_check')),
  status text not null default 'running' check (status in ('running', 'success', 'partial', 'failed')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  items_found integer not null default 0,
  items_imported integer not null default 0,
  items_updated integer not null default 0,
  errors jsonb not null default '[]'::jsonb,
  metadata jsonb not null default '{}'::jsonb
);

create table public.quality_checks (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  status text not null check (status in ('approved', 'warning', 'blocked')),
  score integer not null check (score between 0 and 100),
  issues jsonb not null default '[]'::jsonb,
  checked_at timestamptz not null default now()
);

create table public.store_settings (
  id boolean primary key default true,
  store_name text not null default 'Achadinhos Pro',
  tagline text not null default 'Produtos selecionados com curadoria e compra segura na loja parceira.',
  hero_title text not null default 'Achados de marketplace com curadoria própria',
  hero_subtitle text not null default 'Compare categorias, preço, entrega e produtos Full antes de sair para comprar.',
  primary_color text not null default '#0f766e',
  accent_color text not null default '#f97316',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint store_settings_singleton check (id = true)
);

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger affiliate_sources_set_updated_at before update on public.affiliate_sources
  for each row execute function public.set_updated_at();
create trigger categories_set_updated_at before update on public.categories
  for each row execute function public.set_updated_at();
create trigger products_set_updated_at before update on public.products
  for each row execute function public.set_updated_at();
create trigger scheduler_configs_set_updated_at before update on public.scheduler_configs
  for each row execute function public.set_updated_at();
create trigger store_settings_set_updated_at before update on public.store_settings
  for each row execute function public.set_updated_at();

create index products_status_idx on public.products(status);
create index products_source_idx on public.products(source_id);
create index products_category_idx on public.products(category_id);
create index products_price_idx on public.products(price);
create index products_created_at_idx on public.products(created_at desc);
create index products_last_synced_idx on public.products(last_synced_at);
create index categories_active_idx on public.categories(is_active, sort_order);
create index scheduler_configs_due_idx on public.scheduler_configs(is_active, next_run_at);

alter table public.profiles enable row level security;
alter table public.affiliate_sources enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_specs enable row level security;
alter table public.scheduler_configs enable row level security;
alter table public.scrape_runs enable row level security;
alter table public.quality_checks enable row level security;
alter table public.store_settings enable row level security;

create policy "Profiles are visible to self or admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "Admins manage profiles" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

create policy "Public reads active sources" on public.affiliate_sources
  for select using (is_active = true or public.is_admin());
create policy "Admins manage sources" on public.affiliate_sources
  for all using (public.is_admin()) with check (public.is_admin());

create policy "Public reads active categories" on public.categories
  for select using (is_active = true or public.is_admin());
create policy "Admins manage categories" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

create policy "Public reads active products" on public.products
  for select using (status = 'active' or public.is_admin());
create policy "Admins manage products" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

create policy "Public reads active product images" on public.product_images
  for select using (
    exists (
      select 1 from public.products
      where products.id = product_images.product_id
        and (products.status = 'active' or public.is_admin())
    )
  );
create policy "Admins manage product images" on public.product_images
  for all using (public.is_admin()) with check (public.is_admin());

create policy "Public reads active product specs" on public.product_specs
  for select using (
    exists (
      select 1 from public.products
      where products.id = product_specs.product_id
        and (products.status = 'active' or public.is_admin())
    )
  );
create policy "Admins manage product specs" on public.product_specs
  for all using (public.is_admin()) with check (public.is_admin());

create policy "Admins manage schedulers" on public.scheduler_configs
  for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins read scrape runs" on public.scrape_runs
  for select using (public.is_admin());
create policy "Admins manage scrape runs" on public.scrape_runs
  for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins read quality checks" on public.quality_checks
  for select using (public.is_admin());
create policy "Admins manage quality checks" on public.quality_checks
  for all using (public.is_admin()) with check (public.is_admin());

create policy "Public reads store settings" on public.store_settings
  for select using (true);
create policy "Admins manage store settings" on public.store_settings
  for all using (public.is_admin()) with check (public.is_admin());

insert into public.store_settings (id)
values (true)
on conflict (id) do nothing;

insert into public.affiliate_sources (
  name,
  slug,
  source_type,
  site_code,
  affiliate_id,
  affiliate_tool_id,
  affiliate_url_pattern,
  settings
)
values (
  'Mercado Livre',
  'mercado-livre',
  'mercado_livre',
  'MLB',
  nullif(current_setting('app.mercado_livre_affiliate_id', true), ''),
  nullif(current_setting('app.mercado_livre_affiliate_tool_id', true), ''),
  nullif(current_setting('app.mercado_livre_affiliate_url_pattern', true), ''),
  '{"base_api_url":"https://api.mercadolibre.com"}'::jsonb
)
on conflict (slug) do nothing;
