import { createClient } from "@supabase/supabase-js";

export function createSupabaseClient() {
  // NEXT_PUBLIC_ variables are only inlined when referenced by their full name.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url) {
    throw new Error("環境変数 NEXT_PUBLIC_SUPABASE_URL が設定されていません");
  }
  if (!publishableKey) {
    throw new Error(
      "環境変数 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY が設定されていません",
    );
  }

  return createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
