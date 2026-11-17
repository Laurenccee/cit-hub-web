-- ---------------------------------------------------------------------------
-- Pioneer Guild & Tech Forge officer rosters
--
-- Both desks hang off `students`: a seat always points at a real student
-- record, and deleting the student removes their seats. One row = one seat
-- held for one academic year, so previous terms stay on file as history.
--
-- `academic_year` holds the label the app prints, e.g. `2026–27`
-- (`academicYearLabel()` in src/utils/formatters.ts). The roster query also
-- accepts `2026-27` / `2026–2027` / `2026-2027`, so manual entry is forgiving.
--
-- Run this in the Supabase SQL editor. `.env` points at project
-- fjhexvbtnbqnsqvvozkf.
-- ---------------------------------------------------------------------------

begin;

-- Keeps `updated_at` honest for rows edited straight from the SQL editor or
-- the dashboard. The name is desk-specific so it cannot collide with a
-- pre-existing generic helper used by other tables.
create or replace function public.set_roster_row_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Admin check for write policies. SECURITY DEFINER so the profiles lookup
-- cannot be blocked (or recursed into) by profiles' own row policies.
create or replace function public.is_roster_admin()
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
      and role_id = 0
  );
$$;

revoke all on function public.is_roster_admin() from public;
grant execute on function public.is_roster_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- pioneers — the student government / Pioneer Guild roster
-- ---------------------------------------------------------------------------

create table if not exists public.pioneers (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  position text not null,
  academic_year text not null,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pioneers_student_year_key unique (student_id, academic_year),
  constraint pioneers_position_not_blank check (length(btrim(position)) > 0),
  constraint pioneers_academic_year_not_blank check (length(btrim(academic_year)) > 0)
);

comment on table public.pioneers is
  'Pioneer Guild / student government seats. One row per student per academic year.';
comment on column public.pioneers.position is
  'Seat held, e.g. President, Vice-President, Bursar & Treasurer.';
comment on column public.pioneers.academic_year is
  'School year label, e.g. 2026–27.';

create index if not exists pioneers_academic_year_idx
  on public.pioneers (academic_year);

drop trigger if exists pioneers_set_updated_at on public.pioneers;
create trigger pioneers_set_updated_at
  before update on public.pioneers
  for each row execute function public.set_roster_row_updated_at();

alter table public.pioneers enable row level security;

-- The roster is public reading material (no contact details live here).
drop policy if exists "Pioneers are publicly readable" on public.pioneers;
create policy "Pioneers are publicly readable"
  on public.pioneers
  for select
  using (true);

drop policy if exists "Admins add pioneer seats" on public.pioneers;
create policy "Admins add pioneer seats"
  on public.pioneers
  for insert
  to authenticated
  with check (public.is_roster_admin());

drop policy if exists "Admins edit pioneer seats" on public.pioneers;
create policy "Admins edit pioneer seats"
  on public.pioneers
  for update
  to authenticated
  using (public.is_roster_admin())
  with check (public.is_roster_admin());

drop policy if exists "Admins remove pioneer seats" on public.pioneers;
create policy "Admins remove pioneer seats"
  on public.pioneers
  for delete
  to authenticated
  using (public.is_roster_admin());

-- ---------------------------------------------------------------------------
-- tech_forge — the Tech Forge roster, same shape as pioneers
-- ---------------------------------------------------------------------------

create table if not exists public.tech_forge (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  position text not null,
  academic_year text not null,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tech_forge_student_year_key unique (student_id, academic_year),
  constraint tech_forge_position_not_blank check (length(btrim(position)) > 0),
  constraint tech_forge_academic_year_not_blank check (length(btrim(academic_year)) > 0)
);

comment on table public.tech_forge is
  'Tech Forge seats. One row per student per academic year.';
comment on column public.tech_forge.position is
  'Seat held, e.g. Lead, Fabrication Officer, Records Officer.';
comment on column public.tech_forge.academic_year is
  'School year label, e.g. 2026–27.';

create index if not exists tech_forge_academic_year_idx
  on public.tech_forge (academic_year);

drop trigger if exists tech_forge_set_updated_at on public.tech_forge;
create trigger tech_forge_set_updated_at
  before update on public.tech_forge
  for each row execute function public.set_roster_row_updated_at();

alter table public.tech_forge enable row level security;

drop policy if exists "Tech Forge is publicly readable" on public.tech_forge;
create policy "Tech Forge is publicly readable"
  on public.tech_forge
  for select
  using (true);

drop policy if exists "Admins add Tech Forge seats" on public.tech_forge;
create policy "Admins add Tech Forge seats"
  on public.tech_forge
  for insert
  to authenticated
  with check (public.is_roster_admin());

drop policy if exists "Admins edit Tech Forge seats" on public.tech_forge;
create policy "Admins edit Tech Forge seats"
  on public.tech_forge
  for update
  to authenticated
  using (public.is_roster_admin())
  with check (public.is_roster_admin());

drop policy if exists "Admins remove Tech Forge seats" on public.tech_forge;
create policy "Admins remove Tech Forge seats"
  on public.tech_forge
  for delete
  to authenticated
  using (public.is_roster_admin());

commit;

-- ---------------------------------------------------------------------------
-- Rollback (policies and triggers drop with the tables)
--   drop table if exists public.tech_forge;
--   drop table if exists public.pioneers;
--   drop function if exists public.is_roster_admin();
--   drop function if exists public.set_roster_row_updated_at();
-- ---------------------------------------------------------------------------
