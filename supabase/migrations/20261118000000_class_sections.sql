-- ---------------------------------------------------------------------------
-- Class sections, subject assignments, and per-student enrollments
--
-- Replaces the flattened `class_schedules` + `student_subject_overrides`
-- pair from 20261117000000. The flattened tables repeated the class identity
-- (course + major + year + section) on every timetable row, had no home for a
-- class adviser, and could not distinguish a regular enrolment from a
-- sit-in or an added/dropped subject.
--
-- New shape:
--   * class_sections         — one row per class (course + major + year +
--                              section + term) with an optional adviser.
--   * class_subject_assignments — which subject a class takes, who teaches
--                              it, and every weekly meeting slot.
--   * student_subject_enrollments — per-student exceptions to the class
--                              timetable (sit-in, added subject, dropped
--                              subject). Regular load stays derived from the
--                              class section, so no bulk rows are needed.
--
-- Access rules:
--   * class_sections / class_subject_assignments: publicly readable so guests
--     can view a class timetable; admins write.
--   * student_subject_enrollments: each student reads only their own rows; the
--     registrar reads the whole register. Admins write.
--
-- Run in the Supabase SQL editor after:
--   20261117000000_class_schedule_tables.sql
-- ---------------------------------------------------------------------------

begin;

-- ---------------------------------------------------------------------------
-- class_sections — the class entity (course + major + year + section + term)
-- ---------------------------------------------------------------------------

create table if not exists public.class_sections (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete set null,
  major_id uuid references public.majors(id) on delete set null,
  year_level text not null,
  section text not null,
  adviser_id uuid references public.profiles(id) on delete set null,
  academic_year text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint class_sections_year_level_not_blank
    check (length(btrim(year_level)) > 0),
  constraint class_sections_section_not_blank
    check (length(btrim(section)) > 0),
  constraint class_sections_academic_year_not_blank
    check (length(btrim(academic_year)) > 0)
);

comment on table public.class_sections
  is 'A class cohort: every student sharing course + major + year + section for a term.';
comment on column public.class_sections.adviser_id
  is 'Optional faculty adviser (profiles.id). Adviser names live on personnel.';

-- course_id / major_id are nullable, and Postgres treats NULLs as distinct in
-- a plain unique constraint. Index the coalesced values so "BSIT 2-A general"
-- can only exist once per term.
create unique index if not exists class_sections_identity_idx
  on public.class_sections (
    coalesce(course_id, '00000000-0000-0000-0000-000000000000'::uuid),
    coalesce(major_id, '00000000-0000-0000-0000-000000000000'::uuid),
    year_level,
    section,
    academic_year
  );

create index if not exists class_sections_term_idx
  on public.class_sections (academic_year);

create index if not exists class_sections_adviser_idx
  on public.class_sections (adviser_id);

alter table public.class_sections enable row level security;

drop policy if exists "Class sections are publicly readable" on public.class_sections;
create policy "Class sections are publicly readable"
  on public.class_sections
  for select
  using (true);

drop policy if exists "Admins manage class sections" on public.class_sections;
create policy "Admins manage class sections"
  on public.class_sections
  for all
  to authenticated
  using (public.is_roster_admin())
  with check (public.is_roster_admin());

-- ---------------------------------------------------------------------------
-- class_subject_assignments — subjects a class takes, with teacher + slots
-- ---------------------------------------------------------------------------

create table if not exists public.class_subject_assignments (
  id uuid primary key default gen_random_uuid(),
  class_section_id uuid not null
    references public.class_sections(id) on delete cascade,
  subject_id uuid not null
    references public.subjects(id) on delete cascade,
  teacher_id uuid references public.profiles(id) on delete set null,
  day_of_week text not null,
  start_time time not null,
  end_time time not null,
  room text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint class_subject_assignments_day_not_blank
    check (length(btrim(day_of_week)) > 0),
  constraint class_subject_assignments_end_after_start
    check (end_time > start_time)
);

comment on table public.class_subject_assignments
  is 'One weekly meeting slot for a subject taught to a class section.';
comment on column public.class_subject_assignments.teacher_id
  is 'Faculty profile teaching this class + subject. Names live on personnel.';

-- A class takes a subject once per day/slot; multi-day subjects get one row
-- per meeting day.
create unique index if not exists class_subject_assignments_slot_idx
  on public.class_subject_assignments (
    class_section_id,
    subject_id,
    day_of_week,
    start_time
  );

create index if not exists class_subject_assignments_section_idx
  on public.class_subject_assignments (class_section_id);

create index if not exists class_subject_assignments_subject_idx
  on public.class_subject_assignments (subject_id);

create index if not exists class_subject_assignments_teacher_idx
  on public.class_subject_assignments (teacher_id);

alter table public.class_subject_assignments enable row level security;

drop policy if exists "Class subject assignments are publicly readable"
  on public.class_subject_assignments;
create policy "Class subject assignments are publicly readable"
  on public.class_subject_assignments
  for select
  using (true);

drop policy if exists "Admins manage class subject assignments"
  on public.class_subject_assignments;
create policy "Admins manage class subject assignments"
  on public.class_subject_assignments
  for all
  to authenticated
  using (public.is_roster_admin())
  with check (public.is_roster_admin());

-- ---------------------------------------------------------------------------
-- student_subject_enrollments — per-student exceptions to the class timetable
--
-- Regular load is derived from class_subject_assignments. A row here means:
--   sit_in  — an irregular student attending another class section's subject
--   added   — a subject added on top of the student's regular load
--   dropped — a regular subject removed from the student's load
-- ---------------------------------------------------------------------------

create table if not exists public.student_subject_enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null
    references public.students(id) on delete cascade,
  subject_id uuid not null
    references public.subjects(id) on delete cascade,
  class_section_id uuid
    references public.class_sections(id) on delete set null,
  enrollment_type text not null default 'sit_in',
  academic_year text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint student_subject_enrollments_type_check
    check (enrollment_type in ('sit_in', 'added', 'dropped')),
  constraint student_subject_enrollments_academic_year_not_blank
    check (length(btrim(academic_year)) > 0),
  constraint student_subject_enrollments_one_per_subject_year
    unique (student_id, subject_id, academic_year)
);

comment on table public.student_subject_enrollments
  is 'Per-student subject exceptions: sit-in, added subject, or dropped subject.';
comment on column public.student_subject_enrollments.class_section_id
  is 'Class section the student attends for a sit-in or added subject.';
comment on column public.student_subject_enrollments.is_active
  is 'False marks a dropped subject; sit-in/added rows stay true while enrolled.';

create index if not exists student_subject_enrollments_student_idx
  on public.student_subject_enrollments (student_id);

create index if not exists student_subject_enrollments_year_idx
  on public.student_subject_enrollments (academic_year);

create index if not exists student_subject_enrollments_section_idx
  on public.student_subject_enrollments (class_section_id);

alter table public.student_subject_enrollments enable row level security;

drop policy if exists "Student subject enrollments are readable by signed-in users"
  on public.student_subject_enrollments;
drop policy if exists "Students read their own enrollments"
  on public.student_subject_enrollments;

-- A student reads only their own exceptions; the registrar reads the register.
-- `students.id` is the auth user id, so `auth.uid()` identifies the student.
create policy "Students read their own enrollments"
  on public.student_subject_enrollments
  for select
  to authenticated
  using (student_id = auth.uid() or public.is_roster_admin());

drop policy if exists "Admins manage student subject enrollments"
  on public.student_subject_enrollments;
create policy "Admins manage student subject enrollments"
  on public.student_subject_enrollments
  for all
  to authenticated
  using (public.is_roster_admin())
  with check (public.is_roster_admin());

-- ---------------------------------------------------------------------------
-- Backfill from the flattened tables, then retire them.
--
-- The guards keep the script safe to re-run and safe on a database where the
-- earlier migration was never applied.
-- ---------------------------------------------------------------------------

do $$
begin
  if to_regclass('public.class_schedules') is not null then
    -- One class section per distinct cohort.
    insert into public.class_sections
      (course_id, major_id, year_level, section, academic_year)
    select distinct
      old.course_id,
      old.major_id,
      old.year_level,
      old.section,
      old.academic_year
    from public.class_schedules old
    on conflict do nothing;

    -- One assignment per timetable row.
    insert into public.class_subject_assignments
      (class_section_id, subject_id, teacher_id, day_of_week, start_time, end_time, room)
    select
      cs.id,
      old.subject_id,
      old.instructor_id,
      old.day_of_week,
      old.start_time,
      old.end_time,
      old.room
    from public.class_schedules old
    join public.class_sections cs
      on cs.academic_year = old.academic_year
     and cs.year_level = old.year_level
     and cs.section = old.section
     and cs.course_id is not distinct from old.course_id
     and cs.major_id is not distinct from old.major_id
    on conflict do nothing;
  end if;
end $$;

do $$
begin
  if to_regclass('public.student_subject_overrides') is not null
     and to_regclass('public.class_schedules') is not null then
    insert into public.student_subject_enrollments
      (student_id, subject_id, class_section_id, enrollment_type, academic_year, is_active)
    select
      old.student_id,
      old.subject_id,
      cs.id,
      'sit_in',
      old.academic_year,
      old.is_active
    from public.student_subject_overrides old
    left join public.class_schedules slot
      on slot.id = old.class_schedule_id
    left join public.class_sections cs
      on cs.academic_year = slot.academic_year
     and cs.year_level = slot.year_level
     and cs.section = slot.section
     and cs.course_id is not distinct from slot.course_id
     and cs.major_id is not distinct from slot.major_id
    on conflict (student_id, subject_id, academic_year) do nothing;
  end if;
end $$;

drop table if exists public.student_subject_overrides;
drop table if exists public.class_schedules;

-- PostgREST caches the schema; ask it to refresh so the new tables are
-- queryable as soon as this script commits.
notify pgrst, 'reload schema';

commit;

-- ---------------------------------------------------------------------------
-- Rollback (destructive; the flattened tables are not restored)
--   drop table if exists public.student_subject_enrollments;
--   drop table if exists public.class_subject_assignments;
--   drop table if exists public.class_sections;
-- ---------------------------------------------------------------------------
