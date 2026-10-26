import { createClient } from "@supabase/supabase-js";
import { Database } from "@/types/database";

/**
 * Creates an administrative Supabase client using the private service role key.
 * Strictly for server-side operations (e.g. storage file manipulation, server-side maintenance)
 * after caller identity has been verified. Never expose to the browser.
 */
export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Missing Supabase admin credentials (SUPABASE_SERVICE_ROLE_KEY).");
  }

  return createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
