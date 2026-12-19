import { createSupabaseClient } from "@/lib/supabase/client";

const CONNECTION_TIMEOUT_MS = 5_000;
const PROBE_TABLE = "_connection_check";
const TABLE_NOT_FOUND_CODE = "PGRST205";

export type ConnectionResult = { ok: true } | { ok: false; reason: string };

/**
 * Queries a table that is not expected to exist. "Table not found" can only be
 * answered after the API key is accepted and the database schema is loaded, so
 * it proves the connection works without depending on any real table.
 */
export async function checkSupabaseConnection(): Promise<ConnectionResult> {
  try {
    const { error } = await createSupabaseClient()
      .from(PROBE_TABLE)
      .select("*")
      .limit(1)
      .retry(false)
      .abortSignal(AbortSignal.timeout(CONNECTION_TIMEOUT_MS));

    if (!error || error.code === TABLE_NOT_FOUND_CODE) {
      return { ok: true };
    }
    return { ok: false, reason: error.message };
  } catch (error) {
    return {
      ok: false,
      reason: error instanceof Error ? error.message : String(error),
    };
  }
}
