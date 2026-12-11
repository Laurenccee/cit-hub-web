-- ---------------------------------------------------------------------------
-- Subject assignment slots: lecture/laboratory per slot + room per slot
--
-- Each weekly meeting slot (class_subject_assignments) can now be either a
-- lecture or a laboratory, and carries its own room. This lets a subject have
-- both lecture sessions (e.g. in a classroom) and lab sessions (e.g. in a lab
-- room) with different rooms.
--
-- Access rules unchanged: publicly readable, admins write.
--
-- Run in the Supabase SQL editor after:
--   20261120000000_subject_type_and_credit_units.sql
-- ---------------------------------------------------------------------------

begin;

-- ---------------------------------------------------------------------------
-- subject_type on class_subject_assignments — lecture | laboratory
-- ---------------------------------------------------------------------------

alter table public.class_subject_assignments
  add column if not exists subject_type text not null default 'lecture';

update public.class_subject_assignments
set subject_type = 'lecture'
where subject_type is null or length(btrim(subject_type)) = 0;

alter table public.class_subject_assignments
  drop constraint if exists class_subject_assignments_subject_type_check;

alter table public.class_subject_assignments
  add constraint class_subject_assignments_subject_type_check
  check (subject_type in ('lecture', 'laboratory'));

comment on column public.class_subject_assignments.subject_type
  is 'Delivery kind for this weekly slot: lecture or laboratory.';

-- room already exists; ensure it's nullable text (it already is)
-- No change needed for room column.

-- PostgREST caches the schema; refresh so new column is queryable at once.
notify pgrst, 'reload schema';

commit;

-- ---------------------------------------------------------------------------
-- Rollback
--   alter table public.class_subject_assignments drop constraint if exists class_subject_assignments_subject_type_check;
--   alter table public.class_subject_assignments drop column if exists subject_type;
-- ---------------------------------------------------------------------------