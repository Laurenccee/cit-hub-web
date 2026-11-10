-- Event cover storage: bucket + object policies.
--
-- The `event-images` bucket exists and is public, but it has no storage.objects
-- policies. Authenticated uploads therefore fail with:
--
--   new row violates row-level security policy
--
-- `uploadEventImageAction` (src/actions/image.ts) writes covers to
-- `event-images/<event|event>-<timestamp>.jpg`, so without an INSERT policy no
-- event cover can ever reach storage. `news-images` and `avatar-images` were
-- configured in the dashboard and already allow authenticated writes; this
-- migration brings `event-images` to the same state and keeps it reproducible.
--
-- Write access is intentionally limited to `authenticated` users here because
-- the server actions that call it (`uploadEventImageAction`,
-- `deleteStorageFileAction`) already gate the operation to Admins via
-- `getAuthorizedAdmin`. The bucket is public for reads so the listing, hero,
-- and detail pages can render covers without a signed-in viewer.

insert into storage.buckets (id, name, public)
values ('event-images', 'event-images', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists event_images_read on storage.objects;
create policy event_images_read
    on storage.objects
    for select
    to anon, authenticated
    using (bucket_id = 'event-images');

drop policy if exists event_images_insert on storage.objects;
create policy event_images_insert
    on storage.objects
    for insert
    to authenticated
    with check (bucket_id = 'event-images');

-- `uploadStorageFile` uploads with `upsert: true`, which needs UPDATE as well.
drop policy if exists event_images_update on storage.objects;
create policy event_images_update
    on storage.objects
    for update
    to authenticated
    using (bucket_id = 'event-images')
    with check (bucket_id = 'event-images');

-- `deleteStorageFileAction` removes replaced/orphaned covers.
drop policy if exists event_images_delete on storage.objects;
create policy event_images_delete
    on storage.objects
    for delete
    to authenticated
    using (bucket_id = 'event-images');
