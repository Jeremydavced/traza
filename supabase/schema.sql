-- Esquema de base de datos para Traza (Supabase PostgreSQL)
-- Ejecuta este script una sola vez en el SQL Editor de tu proyecto Supabase.

create table if not exists public.planos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  nombre text not null default 'Mi cuarto',
  ancho_cm integer not null default 300 check (ancho_cm between 120 and 1200),
  largo_cm integer not null default 400 check (largo_cm between 120 and 1200),
  muebles jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists planos_user_id_updated_idx
  on public.planos (user_id, updated_at desc);

create or replace function public.handle_planos_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_planos_updated_at on public.planos;
create trigger set_planos_updated_at
  before update on public.planos
  for each row
  execute function public.handle_planos_updated_at();

alter table public.planos enable row level security;

drop policy if exists "Usuarios leen sus propios planos" on public.planos;
create policy "Usuarios leen sus propios planos"
  on public.planos
  for select
  using (auth.uid() = user_id);

drop policy if exists "Usuarios crean sus propios planos" on public.planos;
create policy "Usuarios crean sus propios planos"
  on public.planos
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Usuarios actualizan sus propios planos" on public.planos;
create policy "Usuarios actualizan sus propios planos"
  on public.planos
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Usuarios eliminan sus propios planos" on public.planos;
create policy "Usuarios eliminan sus propios planos"
  on public.planos
  for delete
  using (auth.uid() = user_id);
