-- Run against an isolated local Supabase database after applying
-- 20261211000000_restrict_profile_self_updates.sql. This test changes only
-- transaction-local JWT claims and rolls back all database changes.

begin;

do $$
begin
  if has_table_privilege('anon', 'public.profiles', 'UPDATE')
     or has_table_privilege('authenticated', 'public.profiles', 'UPDATE') then
    raise exception 'anon/authenticated must not have table UPDATE on profiles';
  end if;

  if has_column_privilege('authenticated', 'public.profiles', 'role_id', 'UPDATE')
     or has_column_privilege('authenticated', 'public.profiles', 'change_password', 'UPDATE') then
    raise exception 'authenticated must not update profiles.role_id or change_password';
  end if;

  if has_table_privilege('anon', 'public.profiles', 'TRUNCATE')
     or has_table_privilege('authenticated', 'public.profiles', 'TRUNCATE') then
    raise exception 'anon/authenticated must not truncate profiles';
  end if;

  if not has_table_privilege('authenticated', 'public.profiles', 'SELECT') then
    raise exception 'authenticated profile reads must remain available';
  end if;

  if not has_column_privilege('service_role', 'public.profiles', 'role_id', 'UPDATE')
     or not has_column_privilege('service_role', 'public.profiles', 'change_password', 'UPDATE') then
    raise exception 'service_role must retain trusted profile update access';
  end if;

  if exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and cmd in ('UPDATE', 'ALL')
      and 'authenticated'::name = any(roles)
  ) then
    raise exception 'profiles must not have an authenticated UPDATE policy';
  end if;
end
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);

do $$
declare
  update_denied boolean := false;
begin
  begin
    update public.profiles set role_id = 0;
  exception
    when insufficient_privilege then
      update_denied := true;
  end;
  if not update_denied then
    raise exception 'a student session must not promote itself to Admin';
  end if;
end
$$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);

do $$
declare
  update_denied boolean := false;
begin
  begin
    update public.profiles set role_id = 0;
  exception
    when insufficient_privilege then
      update_denied := true;
  end;
  if not update_denied then
    raise exception 'a faculty session must not promote itself to Admin';
  end if;
end
$$;

do $$
declare
  update_denied boolean := false;
begin
  begin
    update public.profiles set change_password = false;
  exception
    when insufficient_privilege then
      update_denied := true;
  end;
  if not update_denied then
    raise exception 'an authenticated user must not clear change_password directly';
  end if;
end
$$;

reset role;
set local role service_role;

do $$
begin
  update public.profiles set role_id = role_id where false;
end
$$;

rollback;
