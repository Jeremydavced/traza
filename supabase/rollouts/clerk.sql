-- Traza: activar únicamente después de revisar en un proyecto de pruebas.
-- Sustituir los dos emisores antes de ejecutar. Fallará sin aplicarse si
-- algún marcador sigue presente. Usar el dominio exacto de cada instancia.
begin;
create schema if not exists traza_private;
revoke all on schema traza_private from public;
grant usage on schema traza_private to authenticated;

create table traza_private.identity_issuers (
  provider text primary key check (provider in ('supabase', 'clerk')),
  issuer text not null unique check (issuer like 'https://%' and issuer not like '%REEMPLAZAR%')
);
insert into traza_private.identity_issuers (provider, issuer)
values ('supabase', 'https://REEMPLAZAR_SUPABASE/auth/v1'),
       ('clerk', 'https://REEMPLAZAR_CLERK');
grant select on traza_private.identity_issuers to authenticated;

-- Solo administradores pueden vincular una cuenta anterior. Nunca vincular
-- por un correo enviado por el navegador ni por coincidencia sin verificar.
create table traza_private.identity_links (
  clerk_user_id text primary key check (clerk_user_id ~ '^user_[A-Za-z0-9]+$'),
  legacy_user_id uuid not null unique references auth.users(id) on delete restrict
);
alter table traza_private.identity_links enable row level security;
grant select on traza_private.identity_links to authenticated;
create policy "Leer solo mi vínculo administrativo"
  on traza_private.identity_links for select to authenticated
  using (
    (select auth.jwt()->>'iss') =
      (select issuer from traza_private.identity_issuers where provider = 'clerk')
    and clerk_user_id = (select auth.jwt()->>'sub')
  );

alter table public.planos
  alter column user_id drop not null,
  add column clerk_user_id text,
  add constraint planos_un_solo_propietario
    check (num_nonnulls(user_id, clerk_user_id) = 1),
  add constraint planos_clerk_id_formato
    check (clerk_user_id is null or clerk_user_id ~ '^user_[A-Za-z0-9]+$');
create index planos_clerk_updated_idx on public.planos (clerk_user_id, updated_at desc);

-- Reemplaza la comparación UUID de auth.uid(), incompatible con sub de Clerk.
drop policy if exists "Usuarios leen sus propios planos" on public.planos;
drop policy if exists "Usuarios crean sus propios planos" on public.planos;
drop policy if exists "Usuarios actualizan sus propios planos" on public.planos;
drop policy if exists "Usuarios eliminan sus propios planos" on public.planos;

-- Durante la transición el acceso anterior permanece para sus dueños.
-- La política RESTRICTIVE también limita políticas permisivas preexistentes.
create function traza_private.can_access_plan(legacy_id uuid, clerk_id text)
returns boolean
language sql stable security invoker set search_path = ''
as $$
  select case (select provider from traza_private.identity_issuers where issuer = auth.jwt()->>'iss')
    when 'supabase' then legacy_id::text = auth.jwt()->>'sub'
    when 'clerk' then clerk_id = auth.jwt()->>'sub' or exists (
      select 1 from traza_private.identity_links l
      where l.clerk_user_id = auth.jwt()->>'sub' and l.legacy_user_id = legacy_id
    )
    else false
  end;
$$;
revoke all on function traza_private.can_access_plan(uuid, text) from public;
grant execute on function traza_private.can_access_plan(uuid, text) to authenticated;

create policy "Traza propietario autenticado"
  on public.planos for all to authenticated
  using (traza_private.can_access_plan(user_id, clerk_user_id))
  with check (traza_private.can_access_plan(user_id, clerk_user_id));
create policy "Traza exige propietario incluso con otras políticas"
  on public.planos as restrictive for all to authenticated
  using (traza_private.can_access_plan(user_id, clerk_user_id))
  with check (traza_private.can_access_plan(user_id, clerk_user_id));

alter table public.planos enable row level security;
revoke all on public.planos from public, anon;
revoke update on public.planos from authenticated;
grant select, insert, delete on public.planos to authenticated;
grant update (nombre, ancho_cm, largo_cm, muebles) on public.planos to authenticated;
commit;
