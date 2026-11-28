-- =====================================================================
--  Alivia · Esquema de base de datos para Supabase
--  Ejecuta este archivo completo en: Supabase > SQL Editor > New query
-- =====================================================================

-- ---------- Perfiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 80),
  role text not null default 'debtor' check (role in ('debtor', 'benefactor')),
  country text,
  bio text default '',
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, role, country)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), split_part(new.email, '@', 1)),
    case when new.raw_user_meta_data->>'role' = 'benefactor' then 'benefactor' else 'debtor' end,
    new.raw_user_meta_data->>'country'
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Deudas (parte pública) ----------
create table if not exists public.debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  creditor_type text not null check (creditor_type in ('estado', 'banco')),
  category text not null,
  creditor_name text not null check (char_length(creditor_name) between 2 and 120),
  title text not null check (char_length(title) between 10 and 140),
  amount numeric(16,2) not null check (amount > 0),
  currency text not null default 'EUR',
  reference_hint text,
  description text not null check (char_length(description) >= 80),
  story text default '',
  country text,
  status text not null default 'open' check (status in ('open', 'in_progress', 'paid')),
  amount_paid numeric(16,2) not null default 0 check (amount_paid >= 0),
  proofs_count int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists debts_created_idx on public.debts (created_at desc);

-- ---------- Datos privados de la deuda (solo propietario y benefactores aprobados) ----------
create table if not exists public.debt_private (
  debt_id uuid primary key references public.debts(id) on delete cascade,
  reference_full text,
  payment_instructions text,
  contact_info text
);

-- ---------- Pruebas (metadatos; los archivos van al bucket privado "proofs") ----------
create table if not exists public.proofs (
  id uuid primary key default gen_random_uuid(),
  debt_id uuid not null references public.debts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  file_path text not null unique,
  file_name text not null,
  mime text,
  size bigint,
  created_at timestamptz not null default now()
);

-- ---------- Solicitudes de acceso / intención de pago ----------
create table if not exists public.access_requests (
  id uuid primary key default gen_random_uuid(),
  debt_id uuid not null references public.debts(id) on delete cascade,
  benefactor_id uuid not null references public.profiles(id) on delete cascade,
  message text not null check (char_length(message) between 10 and 2000),
  pledge_amount numeric(16,2),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  unique (debt_id, benefactor_id)
);

-- ---------- Funciones auxiliares ----------
create or replace function public.can_see_private(p_debt uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from debts d where d.id = p_debt and d.user_id = auth.uid())
      or exists (select 1 from access_requests r where r.debt_id = p_debt
                 and r.benefactor_id = auth.uid() and r.status = 'approved');
$$;

create or replace function public.is_benefactor() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'benefactor');
$$;

create or replace function public.platform_stats() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'total', (select count(*) from debts),
    'paid', (select count(*) from debts where status = 'paid'),
    'benefactors', (select count(*) from profiles where role = 'benefactor')
  );
$$;

-- Mantiene proofs_count sincronizado
create or replace function public.sync_proofs_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update debts set proofs_count = (select count(*) from proofs where debt_id = coalesce(new.debt_id, old.debt_id))
  where id = coalesce(new.debt_id, old.debt_id);
  return null;
end $$;
drop trigger if exists proofs_count_trg on public.proofs;
create trigger proofs_count_trg after insert or delete on public.proofs
  for each row execute function public.sync_proofs_count();

-- Al aprobar una solicitud, la deuda pasa a "en proceso de pago"
create or replace function public.on_request_approved() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'approved' and old.status <> 'approved' then
    update debts set status = 'in_progress' where id = new.debt_id and status = 'open';
  end if;
  return new;
end $$;
drop trigger if exists request_approved_trg on public.access_requests;
create trigger request_approved_trg after update on public.access_requests
  for each row execute function public.on_request_approved();

-- Un benefactor no puede cambiar el estado de su propia solicitud
create or replace function public.guard_request_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from debts where id = new.debt_id and user_id = auth.uid()) then
    raise exception 'Solo el titular de la deuda puede responder a la solicitud';
  end if;
  if new.debt_id <> old.debt_id or new.benefactor_id <> old.benefactor_id then
    raise exception 'Cambio no permitido';
  end if;
  return new;
end $$;
drop trigger if exists guard_request_trg on public.access_requests;
create trigger guard_request_trg before update on public.access_requests
  for each row execute function public.guard_request_update();

-- Los usuarios no pueden auto-verificarse ni cambiar de rol
create or replace function public.guard_profile_update() returns trigger
language plpgsql as $$
begin
  if auth.role() = 'authenticated' then
    new.verified := old.verified;
    new.role := old.role;
  end if;
  return new;
end $$;
drop trigger if exists guard_profile_trg on public.profiles;
create trigger guard_profile_trg before update on public.profiles
  for each row execute function public.guard_profile_update();

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.debts enable row level security;
alter table public.debt_private enable row level security;
alter table public.proofs enable row level security;
alter table public.access_requests enable row level security;

drop policy if exists "perfiles visibles" on public.profiles;
create policy "perfiles visibles" on public.profiles for select using (true);
drop policy if exists "editar mi perfil" on public.profiles;
create policy "editar mi perfil" on public.profiles for update using (id = auth.uid());

drop policy if exists "deudas publicas" on public.debts;
create policy "deudas publicas" on public.debts for select using (true);
drop policy if exists "crear mis deudas" on public.debts;
create policy "crear mis deudas" on public.debts for insert with check (user_id = auth.uid());
drop policy if exists "editar mis deudas" on public.debts;
create policy "editar mis deudas" on public.debts for update using (user_id = auth.uid());
drop policy if exists "borrar mis deudas" on public.debts;
create policy "borrar mis deudas" on public.debts for delete using (user_id = auth.uid());

drop policy if exists "privado lectura" on public.debt_private;
create policy "privado lectura" on public.debt_private for select using (public.can_see_private(debt_id));
drop policy if exists "privado escritura" on public.debt_private;
create policy "privado escritura" on public.debt_private for all
  using (exists (select 1 from debts d where d.id = debt_id and d.user_id = auth.uid()))
  with check (exists (select 1 from debts d where d.id = debt_id and d.user_id = auth.uid()));

drop policy if exists "pruebas lectura" on public.proofs;
create policy "pruebas lectura" on public.proofs for select using (public.can_see_private(debt_id));
drop policy if exists "pruebas alta" on public.proofs;
create policy "pruebas alta" on public.proofs for insert with check (
  user_id = auth.uid() and exists (select 1 from debts d where d.id = debt_id and d.user_id = auth.uid()));
drop policy if exists "pruebas baja" on public.proofs;
create policy "pruebas baja" on public.proofs for delete using (user_id = auth.uid());

drop policy if exists "solicitudes lectura" on public.access_requests;
create policy "solicitudes lectura" on public.access_requests for select using (
  benefactor_id = auth.uid() or exists (select 1 from debts d where d.id = debt_id and d.user_id = auth.uid()));
drop policy if exists "solicitudes alta" on public.access_requests;
create policy "solicitudes alta" on public.access_requests for insert with check (
  benefactor_id = auth.uid() and public.is_benefactor() and status = 'pending'
  and not exists (select 1 from debts d where d.id = debt_id and d.user_id = auth.uid()));
drop policy if exists "solicitudes respuesta" on public.access_requests;
create policy "solicitudes respuesta" on public.access_requests for update using (
  exists (select 1 from debts d where d.id = debt_id and d.user_id = auth.uid()));

-- ---------- Almacenamiento privado de pruebas ----------
insert into storage.buckets (id, name, public) values ('proofs', 'proofs', false)
on conflict (id) do update set public = false;

drop policy if exists "pruebas subir" on storage.objects;
create policy "pruebas subir" on storage.objects for insert to authenticated with check (
  bucket_id = 'proofs' and exists (
    select 1 from public.debts d where d.id::text = split_part(name, '/', 1) and d.user_id = auth.uid()));
drop policy if exists "pruebas ver" on storage.objects;
create policy "pruebas ver" on storage.objects for select to authenticated using (
  bucket_id = 'proofs' and public.can_see_private(split_part(name, '/', 1)::uuid));
drop policy if exists "pruebas borrar" on storage.objects;
create policy "pruebas borrar" on storage.objects for delete to authenticated using (
  bucket_id = 'proofs' and exists (
    select 1 from public.debts d where d.id::text = split_part(name, '/', 1) and d.user_id = auth.uid()));
