import { createClient } from '@supabase/supabase-js';

/**
 * Supabase client khusus server-side dengan Service Role Key
 * Digunakan untuk operasi berhak akses tinggi (bypassing RLS) seperti
 * upload storage sistem atau pembersihan data di background API.
 */
export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL belum dikonfigurasi di environment variable.');
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
