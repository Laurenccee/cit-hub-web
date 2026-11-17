-- ---------------------------------------------------------------------------
-- Tech Forge role
--
-- Pioneer and Tech Forge members are students holding a seat, but they get
-- different access. `pioneers` seats map to role 3 (already in `roles`);
-- Tech Forge needs its own role so it is not mistaken for a Pioneer.
--
-- Run this in the Supabase SQL editor after
-- 20261116000000_pioneers_tech_forge_tables.sql.
-- ---------------------------------------------------------------------------

begin;

insert into public.roles (id, role_name)
values (4, 'tech_forge')
on conflict (id) do update set role_name = excluded.role_name;

commit;

-- ---------------------------------------------------------------------------
-- Rollback
--   delete from public.roles where id = 4;
-- ---------------------------------------------------------------------------
