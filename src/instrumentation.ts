export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { checkSupabaseConnection } = await import("@/lib/supabase/connection");
  const result = await checkSupabaseConnection();

  if (result.ok) {
    console.info("[Supabase] 接続成功");
  } else {
    console.error(`[Supabase] 接続失敗: ${result.reason}`);
  }
}
