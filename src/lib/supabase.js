import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const SUPABASE_PUBLIC_KEY = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();

export const isCmsConfigured = Boolean(
  SUPABASE_URL &&
    SUPABASE_PUBLIC_KEY &&
    !SUPABASE_URL.includes('your-project-ref') &&
    !SUPABASE_PUBLIC_KEY.includes('your-supabase-') &&
    SUPABASE_URL.startsWith('http') &&
    SUPABASE_PUBLIC_KEY.length > 20
);

/**
 * Strict read-only anonymous client for public CMS tables ONLY.
 * No session persistence, no auth tokens, no CRM table access.
 */
export const supabaseCms = isCmsConfigured
  ? createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    })
  : null;
