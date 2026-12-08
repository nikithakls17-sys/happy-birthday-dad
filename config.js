// Fill these in from your Supabase project (Project Settings → API).
// The anon / publishable key is meant to be public — Row Level Security
// (set up by supabase/setup.sql) controls what visitors can do.
// Leave them empty to try the site in "preview mode" (nothing is saved).

export default {
  SUPABASE_URL: '',        // e.g. 'https://abcdefghijkl.supabase.co'
  SUPABASE_ANON_KEY: '',   // the "anon public" key (eyJ...) or "publishable" key (sb_publishable_...)
  BUCKET: 'tribute',       // storage bucket name — must match supabase/setup.sql
};
