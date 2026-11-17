-- ---------------------------------------------------------------------------
-- Class schedule / timetable system
--
-- subjects — catalog of subjects offered by the college
-- class_schedules — master timetable per class section (course + year + section)
-- student_subject_overrides — per-student subject assignments for irregular
--   students who need to take subjects outside their class section
--
-- Access rules:
--   * subjects: publicly readable (class schedules reference them)
--   * class_schedules: publicly readable (guests view class timetables)
--   * student_subject_overrides: signed-in users read; admins write
--
-- Run in the Supabase SQL editor after:
--   20261116000300_organizations.sql
-- ---------------------------------------------------------------------------

begin;

-- ---------------------------------------------------------------------------
-- subjects — the subject catalog
-- ---------------------------------------------------------------------------

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  units integer not null default 3,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subjects_code_not_blank check (length(btrim(code)) > 0),
  constraint subjects_name_not_blank check (length(btrim(name)) > 0),
  constraint subjects_units_positive check (units > 0)
);

comment on table public.subjects is 'Catalog of subjects offered, e.g. AT-101 Thermodynamics & Machine Tooling.';
comment on column public.subjects.code is 'Subject code, e.g. AT-101, MATH-104.';
comment on column public.subjects.units is 'Credit units for the subject.';

alter table public.subjects enable row level security;

drop policy if exists "Subjects are publicly readable" on public.subjects;
create policy "Subjects are publicly readable"
  on public.subjects
  for select
  using (true);

drop policy if exists "Admins manage subjects" on public.subjects;
create policy "Admins manage subjects"
  on public.subjects
  for all
  to authenticated
  using (public.is_roster_admin())
  with check (public.is_roster_admin());

-- ---------------------------------------------------------------------------
-- class_schedules — master timetable per class section
-- ---------------------------------------------------------------------------

create table if not exists public.class_schedules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete set null,
  year_level text not null,
  section text not null,
  major_id uuid references public.majors(id) on delete set null,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  instructor_id uuid references public.profiles(id) on delete set null,
  day_of_week text not null,
  start_time time not null,
  end_time time not null,
  room text,
  academic_year text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint class_schedules_year_level_not_blank check (length(btrim(year_level)) > 0),
  constraint class_schedules_section_not_blank check (length(btrim(section)) > 0),
  constraint class_schedules_day_not_blank check (length(btrim(day_of_week)) > 0),
  constraint class_schedules_end_after_start check (end_time > start_time),
  constraint class_schedules_academic_year_not_blank check (length(btrim(academic_year)) > 0)
);

comment on table public.class_schedules is 'Master weekly timetable for a class section (course + year + section).';
comment on column public.class_schedules.year_level is 'Year level, e.g. 1st Year, 2nd Year.';
comment on column public.class_schedules.section is 'Section letter, e.g. A, B.';
comment on column public.class_schedules.instructor_id is 'Faculty profile who teaches this section.';
comment on column public.class_schedules.day_of_week is 'Day of week, e.g. MON, TUE, WED, THU, FRI.';
comment on column public.class_schedules.academic_year is 'School year label, e.g. 2026-27.';

alter table public.class_schedules enable row level security;

drop policy if exists "Class schedules are publicly readable" on public.class_schedules;
create policy "Class schedules are publicly readable"
  on public.class_schedules
  for select
  using (true);

drop policy if exists "Admins manage class schedules" on public.class_schedules;
create policy "Admins manage class schedules"
  on public.class_schedules
  for all
  to authenticated
  using (public.is_roster_admin())
  with check (public.is_roster_admin());

-- ---------------------------------------------------------------------------
-- student_subject_overrides — per-student subject assignments for irregulars
-- ---------------------------------------------------------------------------

create table if not exists public.student_subject_overrides (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  class_schedule_id uuid references public.class_schedules(id) on delete set null,
  academic_year text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint student_subject_overrides_academic_year_not_blank
    check (length(btrim(academic_year)) > 0),
  constraint student_subject_overrides_one_per_subject_year
    unique (student_id, subject_id, academic_year)
);

comment on table public.student_subject_overrides is 'Per-student subject assignments for irregular students outside their class section.';
comment on column public.student_subject_overrides.class_schedule_id
  is 'Optional reference to the class schedule entry this override replaces.';
comment on column public.student_subject_overrides.academic_year
  is 'School year label, e.g. 2026-27.';

alter table public.student_subject_overrides enable row level security;

drop policy if exists "Student subject overrides are readable by signed-in users" on public.student_subject_overrides;
create policy "Student subject overrides are readable by signed-in users"
  on public.student_subject_overrides
  for select
  to authenticated
  using (true);

drop policy if exists "Admins manage student subject overrides" on public.student_subject_overrides;
create policy "Admins manage student subject overrides"
  on public.student_subject_overrides
  for all
  to authenticated
  using (public.is_roster_admin())
  with check (public.is_roster_admin());

-- ---------------------------------------------------------------------------
-- Indexes for common lookups
-- ---------------------------------------------------------------------------

create index if not exists class_schedules_class_idx
  on public.class_schedules (course_id, year_level, section, major_id);

create index if not exists class_schedules_instructor_idx
  on public.class_schedules (instructor_id);

create index if not exists class_schedules_academic_year_idx
  on public.class_schedules (academic_year);

create index if not exists student_subject_overrides_student_idx
  on public.student_subject_overrides (student_id);

create index if not exists student_subject_overrides_year_idx
  on public.student_subject_overrides (academic_year);

commit;

-- ---------------------------------------------------------------------------
-- Rollback
--   drop table if exists public.student_subject_overrides;
--   drop table if exists public.class_schedules;
--   drop table if exists public.subjects;
-- ---------------------------------------------------------------------------
