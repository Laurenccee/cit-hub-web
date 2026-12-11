-- ---------------------------------------------------------------------------
-- Subjects: lecture/laboratory kind + fractional credit units
--
-- Subjects are delivered either as a lecture or as a laboratory section, and
-- credit units are not always whole numbers (e.g. 4.25). `units` was an
-- integer, so a fractional credit could not be recorded.
--
-- Access rules are unchanged: subjects stay publicly readable, admins write.
--
-- Run in the Supabase SQL editor after:
--   20261118000000_class_sections.sql
-- ---------------------------------------------------------------------------

begin;

-- ---------------------------------------------------------------------------
-- subject_type — lecture | laboratory
-- ---------------------------------------------------------------------------

alter table public.subjects
  add column if not exists subject_type text not null default 'lecture';

update public.subjects
set subject_type = 'lecture'
where subject_type is null or length(btrim(subject_type)) = 0;

alter table public.subjects
  drop constraint if exists subjects_subject_type_check;

alter table public.subjects
  add constraint subjects_subject_type_check
  check (subject_type in ('lecture', 'laboratory'));

comment on column public.subjects.subject_type
  is 'Delivery kind: lecture or laboratory.';

-- ---------------------------------------------------------------------------
-- units — integer to numeric(4,2) so 4.25 is representable
-- ---------------------------------------------------------------------------

alter table public.subjects
  alter column units type numeric(4, 2) using units::numeric(4, 2);

alter table public.subjects
  alter column units set default 3;

alter table public.subjects
  drop constraint if exists subjects_units_positive;

alter table public.subjects
  add constraint subjects_units_positive
  check (units > 0 and units <= 24);

comment on column public.subjects.units
  is 'Credit units, possibly fractional (e.g. 3, 4.25).';

-- PostgREST caches the schema; refresh so the new column is queryable at once.
notify pgrst, 'reload schema';

commit;

-- ---------------------------------------------------------------------------
-- Rollback (destructive for fractional units)
--   alter table public.subjects drop constraint if exists subjects_subject_type_check;
--   alter table public.subjects drop column if exists subject_type;
--   alter table public.subjects alter column units type integer using round(units)::integer;
-- ---------------------------------------------------------------------------
