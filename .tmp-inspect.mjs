import { createClient } from '@supabase/supabase-js';

const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);

const { data: events, error } = await admin
  .from('events')
  .select('id, title, slug, image_url, image_alt, is_published, is_archived, start_date, updated_at');

console.log('events:', error ? error.message : events.length);
for (const e of events ?? []) {
  console.log(JSON.stringify(e, null, 2));
  if (e.image_url) {
    const res = await fetch(e.image_url);
    console.log('  direct fetch:', res.status, res.headers.get('content-type'), res.headers.get('content-length'));
  }
}
