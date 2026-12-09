import { createClient } from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from './env.js';

let supabase = null;

if (isSupabaseConfigured) {
  supabase = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: { persistSession: false },
  });
} else {
  console.warn(
    '[Supabase] SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diisi di server/.env. Upload PDF tidak aktif sampai dikonfigurasi.'
  );
}

export const SUPABASE_BUCKET = env.supabaseBucket;
export { supabase, isSupabaseConfigured };
