begin;

drop policy if exists "Users can update own profile" on public.profiles;

revoke update on table public.profiles from public, anon, authenticated;
revoke update (id, email, role_id, created_at, updated_at, change_password)
  on table public.profiles
  from public, anon, authenticated;
revoke truncate on table public.profiles from public, anon, authenticated;

commit;
