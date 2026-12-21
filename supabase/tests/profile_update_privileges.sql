-- Finding #1 regression test: profile rows must not be modifiable by PUBLIC,
-- anon or authenticated, while service_role keeps its trusted write access.
--
-- Run ONLY against an isolated local Supabase database (never production or a
-- shared staging project) AFTER applying
-- supabase/migrations/20261211000000_restrict_profile_self_updates.sql, as a
-- role that can SET ROLE to anon / authenticated / service_role (the local
-- `postgres` role):
--
--   psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
--     -v ON_ERROR_STOP=1 -v confirm_isolated_db=1 \
--     -f supabase/tests/profile_update_privileges.sql
--
-- Everything runs inside one transaction that is rolled back, and the fixtures
-- are synthetic users (`*@example.invalid`), so no real accounts are needed or
-- touched. The script aborts on the first failed assertion.

\set ON_ERROR_STOP on

\if :{?confirm_isolated_db}
\else
  \echo 'Refusing to run: pass -v confirm_isolated_db=1 to confirm this is an isolated local database.'
  \quit
\endif

begin;

do $$
begin
  perform set_config('finding1.student_id', 'f1ed0000-0000-4000-8000-000000000001', true);
  perform set_config('finding1.faculty_id', 'f1ed0000-0000-4000-8000-000000000002', true);
end
$$;

-- ---------------------------------------------------------------------------
-- 0. Preflight: the environment must be able to run this test meaningfully.
-- ---------------------------------------------------------------------------
do $$
declare
  student constant uuid := current_setting('finding1.student_id')::uuid;
  faculty constant uuid := current_setting('finding1.faculty_id')::uuid;
  r text;
begin
  foreach r in array array['anon', 'authenticated', 'service_role'] loop
    if not exists (select 1 from pg_roles where rolname = r) then
      raise exception 'Preflight: role % does not exist; run this against a Supabase database', r;
    end if;
    if not pg_has_role(current_user, r::name, 'MEMBER') then
      raise exception 'Preflight: % cannot SET ROLE %; run as the local postgres role', current_user, r;
    end if;
  end loop;

  if to_regclass('public.profiles') is null then
    raise exception 'Preflight: public.profiles does not exist';
  end if;

  if not (select relrowsecurity from pg_class where oid = 'public.profiles'::regclass) then
    raise exception 'Preflight: RLS is not enabled on public.profiles';
  end if;

  foreach r in array array['id', 'email', 'role_id', 'change_password'] loop
    if not exists (
      select 1 from pg_attribute
      where attrelid = 'public.profiles'::regclass and attname = r and attnum > 0 and not attisdropped
    ) then
      raise exception 'Preflight: public.profiles.% does not exist', r;
    end if;
  end loop;

  if exists (select 1 from auth.users where id in (student, faculty))
     or exists (select 1 from public.profiles where id in (student, faculty)) then
    raise exception 'Preflight: fixture ids already exist; a previous run was not rolled back';
  end if;

  raise notice 'PASS [preflight]';
end
$$;

-- ---------------------------------------------------------------------------
-- 1. Static privileges: effective, inherited, PUBLIC, table- and column-level.
-- ---------------------------------------------------------------------------
do $$
declare
  rel constant text := 'public.profiles';
  violations text[] := '{}';
  r record;
begin
  -- 1a. Effective privileges for anon / authenticated. Postgres folds in PUBLIC
  -- grants and inherited role membership here, and has_any_column_privilege
  -- is true if the table OR any single column is updatable.
  for r in select g::name as grantee from unnest(array['anon', 'authenticated']) g loop
    if has_table_privilege(r.grantee, rel, 'UPDATE') then
      violations := violations || format('%s has table-level UPDATE', r.grantee);
    end if;
    if has_any_column_privilege(r.grantee, rel, 'UPDATE') then
      violations := violations || format('%s has UPDATE on the table or at least one column', r.grantee);
    end if;
    if has_table_privilege(r.grantee, rel, 'TRUNCATE') then
      violations := violations || format('%s has TRUNCATE', r.grantee);
    end if;
  end loop;

  -- 1b. Every current column individually, so a column added later with its own
  -- grant is caught by name rather than hidden behind a table-level result.
  for r in
    select g::name as grantee, a.attname::text as column_name
    from unnest(array['anon', 'authenticated']) g
    cross join pg_attribute a
    where a.attrelid = 'public.profiles'::regclass and a.attnum > 0 and not a.attisdropped
  loop
    if has_column_privilege(r.grantee, rel, r.column_name, 'UPDATE') then
      violations := violations || format('%s can UPDATE column %s', r.grantee, r.column_name);
    end if;
  end loop;

  -- 1c. PUBLIC itself (grantee oid 0), from the raw ACLs: table-level UPDATE and
  -- TRUNCATE, plus any column-level UPDATE ACL entry.
  for r in
    select a.privilege_type
    from pg_class c,
         aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) a
    where c.oid = 'public.profiles'::regclass
      and a.grantee = 0
      and a.privilege_type in ('UPDATE', 'TRUNCATE')
  loop
    violations := violations || format('PUBLIC has table-level %s', r.privilege_type);
  end loop;

  for r in
    select att.attname::text as column_name
    from pg_attribute att, aclexplode(att.attacl) a
    where att.attrelid = 'public.profiles'::regclass
      and att.attnum > 0 and not att.attisdropped
      and att.attacl is not null
      and a.grantee = 0
      and a.privilege_type = 'UPDATE'
  loop
    violations := violations || format('PUBLIC has UPDATE on column %s', r.column_name);
  end loop;

  -- 1d. Roles that anon / authenticated are members of (including NOINHERIT
  -- ones they could SET ROLE into) must not be a back door either.
  for r in
    select g::name as grantee, m.rolname::text as member_of, m.rolsuper, m.rolbypassrls
    from unnest(array['anon', 'authenticated']) g
    join pg_roles m on m.rolname <> g::name and pg_has_role(g::name, m.oid, 'MEMBER')
  loop
    if r.rolsuper or r.rolbypassrls then
      violations := violations || format('%s is a member of %s, which is superuser/bypassrls', r.grantee, r.member_of);
    end if;
    if has_any_column_privilege(r.member_of::name, rel, 'UPDATE')
       or has_table_privilege(r.member_of::name, rel, 'TRUNCATE') then
      violations := violations || format('%s is a member of %s, which can UPDATE/TRUNCATE profiles', r.grantee, r.member_of);
    end if;
  end loop;

  -- 1e. The trusted path and the read path must survive the lockdown.
  if not has_column_privilege('service_role', rel, 'role_id', 'UPDATE')
     or not has_column_privilege('service_role', rel, 'change_password', 'UPDATE') then
    violations := violations || 'service_role lost UPDATE on role_id/change_password'::text;
  end if;
  if not has_table_privilege('authenticated', rel, 'SELECT') then
    violations := violations || 'authenticated lost SELECT on profiles'::text;
  end if;

  if cardinality(violations) > 0 then
    raise exception E'Privilege violations on public.profiles:\n - %', array_to_string(violations, E'\n - ');
  end if;

  raise notice 'PASS [static privileges]';
end
$$;

-- ---------------------------------------------------------------------------
-- 2. RLS policies: no permissive UPDATE/ALL policy may reach anon/authenticated,
--    whether named directly, via PUBLIC, or via a role they are members of.
--    INSERT is checked too: a self-insert of role_id = 0 is the same escalation.
-- ---------------------------------------------------------------------------
do $$
declare
  offenders text;
begin
  select string_agg(
           format('%s (%s, roles: %s)',
                  p.polname,
                  case p.polcmd when 'w' then 'UPDATE' when '*' then 'ALL' when 'a' then 'INSERT' end,
                  case when 0::oid = any (p.polroles) then 'PUBLIC'
                       else (select string_agg(ro.rolname, ',') from pg_roles ro where ro.oid = any (p.polroles)) end),
           E'\n - ')
    into offenders
  from pg_policy p
  where p.polrelid = 'public.profiles'::regclass
    and p.polpermissive
    and p.polcmd in ('w', '*', 'a')
    and (
      0::oid = any (p.polroles)
      or exists (
        select 1
        from unnest(p.polroles) as pr(role_oid)
        where pg_has_role('anon'::name, pr.role_oid, 'MEMBER')
           or pg_has_role('authenticated'::name, pr.role_oid, 'MEMBER')
      )
    );

  if offenders is not null then
    raise exception E'Permissive write policies still reach anon/authenticated on public.profiles:\n - %', offenders;
  end if;

  raise notice 'PASS [no UPDATE/ALL/INSERT policy reaches anon or authenticated]';
end
$$;

-- ---------------------------------------------------------------------------
-- 3. Fixtures (synthetic, transaction-scoped). The service_role/postgres setup
--    runs as the current (owner) role; nothing here touches real accounts.
-- ---------------------------------------------------------------------------
do $$
declare
  student constant uuid := current_setting('finding1.student_id')::uuid;
  faculty constant uuid := current_setting('finding1.faculty_id')::uuid;
  n int;
begin
  insert into public.roles (id, role_name)
  values (0, 'admin'), (1, 'faculty'), (2, 'student')
  on conflict do nothing;

  insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at)
  values
    (student, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'finding1-student@example.invalid', now(), now()),
    (faculty, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'finding1-faculty@example.invalid', now(), now());

  -- Upsert: an auth.users trigger may already have created the profile rows.
  insert into public.profiles (id, email, role_id, change_password)
  values
    (student, 'finding1-student@example.invalid', 2, true),
    (faculty, 'finding1-faculty@example.invalid', 1, true)
  on conflict (id) do update
    set email = excluded.email,
        role_id = excluded.role_id,
        change_password = excluded.change_password;

  select count(*) into n from public.profiles where id in (student, faculty);
  if n <> 2 then
    raise exception 'Fixtures: expected 2 profile rows, found %', n;
  end if;
  if (select role_id from public.profiles where id = student) is distinct from 2
     or (select role_id from public.profiles where id = faculty) is distinct from 1
     or exists (select 1 from public.profiles where id in (student, faculty) and change_password is not true) then
    raise exception 'Fixtures: student/faculty profiles do not have the expected starting state';
  end if;

  raise notice 'PASS [fixtures]';
end
$$;

-- ---------------------------------------------------------------------------
-- 4. Authenticated SELECT still works: each fixture user can read their own row.
-- ---------------------------------------------------------------------------
do $$
declare
  student constant uuid := current_setting('finding1.student_id')::uuid;
  faculty constant uuid := current_setting('finding1.faculty_id')::uuid;
  c record;
  seen int;
  seen_role int;
begin
  for c in
    select * from (values ('student', student, 2), ('faculty', faculty, 1)) as t(label, subject, expected_role)
  loop
    perform set_config('request.jwt.claim.sub', c.subject::text, true);
    perform set_config('request.jwt.claim.role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', c.subject, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';

    select count(*), max(role_id) into seen, seen_role from public.profiles where id = c.subject;

    reset role;

    if seen <> 1 or seen_role is distinct from c.expected_role then
      raise exception 'FAIL [%]: authenticated user cannot read their own profile (rows=%, role_id=%)', c.label, seen, seen_role;
    end if;
    raise notice 'PASS [% can still read their own profile]', c.label;
  end loop;
end
$$;

-- ---------------------------------------------------------------------------
-- 5. Behavioural denial. Every statement targets a fixture row that section 3
--    proved exists, and each must fail with a *privilege* error
--    ("permission denied for table profiles"). RLS-only rejection and a silent
--    "0 rows updated" both count as failures, so a statement cannot pass
--    merely because nothing matched.
-- ---------------------------------------------------------------------------
do $$
declare
  student constant uuid := current_setting('finding1.student_id')::uuid;
  faculty constant uuid := current_setting('finding1.faculty_id')::uuid;
  c record;
  v_state text;
  v_message text;
begin
  for c in
    select * from (values
      ('student promotes self to Admin', 'authenticated', student,
        format('update public.profiles set role_id = 0 where id = %L', student)),
      ('faculty promotes self to Admin', 'authenticated', faculty,
        format('update public.profiles set role_id = 0 where id = %L', faculty)),
      ('student clears own change_password', 'authenticated', student,
        format('update public.profiles set change_password = false where id = %L', student)),
      ('faculty clears own change_password', 'authenticated', faculty,
        format('update public.profiles set change_password = false where id = %L', faculty)),
      ('student edits own email', 'authenticated', student,
        format('update public.profiles set email = ''tampered@example.invalid'' where id = %L', student)),
      ('student promotes another user', 'authenticated', student,
        format('update public.profiles set role_id = 0 where id = %L', faculty)),
      ('student runs an unfiltered update', 'authenticated', student,
        'update public.profiles set role_id = 0'),
      ('student upserts own row to Admin', 'authenticated', student,
        format('insert into public.profiles (id, role_id) values (%L, 0) on conflict (id) do update set role_id = excluded.role_id', student)),
      ('anon updates a fixture profile', 'anon', null::uuid,
        format('update public.profiles set role_id = 0 where id = %L', student)),
      ('student truncates profiles', 'authenticated', student,
        'truncate table public.profiles'),
      ('anon truncates profiles', 'anon', null::uuid,
        'truncate table public.profiles')
    ) as t(label, db_role, subject, statement)
  loop
    v_state := null;
    v_message := null;

    perform set_config('request.jwt.claim.sub', coalesce(c.subject::text, ''), true);
    perform set_config('request.jwt.claim.role', c.db_role, true);
    perform set_config('request.jwt.claims', json_build_object('sub', c.subject, 'role', c.db_role)::text, true);
    execute format('set local role %I', c.db_role);

    begin
      execute c.statement;
      v_state := 'succeeded';
    exception when others then
      get stacked diagnostics v_state = returned_sqlstate, v_message = message_text;
    end;

    reset role;

    if v_state = 'succeeded' then
      raise exception 'FAIL [%]: statement ran without error', c.label;
    end if;
    if v_state <> '42501' or v_message not like 'permission denied for table profiles%' then
      raise exception 'FAIL [%]: expected a privilege denial, got SQLSTATE % (%)', c.label, v_state, v_message;
    end if;

    raise notice 'PASS [%]: %', c.label, v_message;
  end loop;
end
$$;

-- ---------------------------------------------------------------------------
-- 6. The denied attempts changed nothing (checked as the owner, not as the
--    role under test), and TRUNCATE did not run.
-- ---------------------------------------------------------------------------
do $$
declare
  student constant uuid := current_setting('finding1.student_id')::uuid;
  faculty constant uuid := current_setting('finding1.faculty_id')::uuid;
begin
  if (select count(*) from public.profiles where id in (student, faculty)) <> 2 then
    raise exception 'FAIL [state]: a fixture profile disappeared';
  end if;
  if (select role_id from public.profiles where id = student) is distinct from 2
     or (select role_id from public.profiles where id = faculty) is distinct from 1 then
    raise exception 'FAIL [state]: a role_id changed despite the denials';
  end if;
  if exists (select 1 from public.profiles where id in (student, faculty) and change_password is not true) then
    raise exception 'FAIL [state]: change_password was cleared despite the denials';
  end if;
  if (select email from public.profiles where id = student) <> 'finding1-student@example.invalid' then
    raise exception 'FAIL [state]: email changed despite the denial';
  end if;

  raise notice 'PASS [denied attempts left fixture rows unchanged]';
end
$$;

-- ---------------------------------------------------------------------------
-- 7. service_role can still update a real fixture row (the path used by
--    syncStudentRole and resetPasswordAction). Done under a savepoint so the
--    change is rolled back and the restore is verified.
-- ---------------------------------------------------------------------------
savepoint service_role_update;

do $$
declare
  student constant uuid := current_setting('finding1.student_id')::uuid;
  v_rows bigint;
  v_role int;
  v_flag boolean;
begin
  perform set_config('request.jwt.claim.role', 'service_role', true);
  perform set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  execute 'set local role service_role';

  update public.profiles
     set role_id = 1, change_password = false
   where id = student;
  get diagnostics v_rows = row_count;

  reset role;

  if v_rows <> 1 then
    raise exception 'FAIL [service_role]: expected to update exactly 1 fixture row, updated %', v_rows;
  end if;

  select role_id, change_password into v_role, v_flag from public.profiles where id = student;
  if v_role is distinct from 1 or v_flag is distinct from false then
    raise exception 'FAIL [service_role]: update did not persist (role_id=%, change_password=%)', v_role, v_flag;
  end if;

  raise notice 'PASS [service_role updated role_id and change_password on a fixture profile]';
end
$$;

rollback to savepoint service_role_update;

do $$
declare
  student constant uuid := current_setting('finding1.student_id')::uuid;
begin
  if (select role_id from public.profiles where id = student) is distinct from 2
     or (select change_password from public.profiles where id = student) is distinct from true then
    raise exception 'FAIL [service_role rollback]: fixture was not restored after rollback to savepoint';
  end if;

  raise notice 'PASS [service_role change rolled back to the savepoint]';
end
$$;

rollback;

-- Outside the transaction: nothing from this test may have been committed.
-- (The transaction-local settings are gone after rollback, so the fixture ids
-- are repeated here as literals.)
do $$
begin
  if exists (
       select 1 from auth.users
       where id in ('f1ed0000-0000-4000-8000-000000000001', 'f1ed0000-0000-4000-8000-000000000002')
     )
     or exists (
       select 1 from public.profiles
       where id in ('f1ed0000-0000-4000-8000-000000000001', 'f1ed0000-0000-4000-8000-000000000002')
     ) then
    raise exception 'FAIL [cleanup]: fixture rows survived the rollback';
  end if;

  raise notice 'PASS [cleanup]: all fixtures rolled back; all profile update-privilege checks passed';
end
$$;
