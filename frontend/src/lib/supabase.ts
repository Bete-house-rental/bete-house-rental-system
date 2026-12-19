import { createClient } from "@supabase/supabase-js";

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

if (!rawSupabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Supabase URL or Anon Key is missing. Check frontend/.env for VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY."
  );
}

if (!/^https?:\/\/.+/.test(rawSupabaseUrl)) {
  throw new Error(
    "VITE_SUPABASE_URL must start with https:// (for example, https://your-project.supabase.co)."
  );
}

export const SUPABASE_URL = rawSupabaseUrl.replace(/\/+$/, "");
export const SUPABASE_ANON_KEY = supabaseAnonKey;

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});

export async function testSupabaseConnection() {
  const { error } = await supabase.from("houses").select("id").limit(1);

  if (error) {
    console.error("Supabase connection test failed:", error.message);
    return false;
  }

  console.log("Supabase connection successful!");
  return true;
}
