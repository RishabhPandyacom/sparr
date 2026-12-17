import "server-only";
import { createClient } from "@/lib/supabase/server";

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

/**
 * Server-side call to the Python API with the signed-in user's token.
 * Returns `null` (never throws) when the API is unreachable or rejects the
 * request, so a page can show a friendly state instead of crashing.
 */
export async function apiServer<T>(path: string): Promise<T | null> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return null;
    const res = await fetch(`${API_URL}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** Server-side write to the Python API (e.g. from a server action). Returns null on failure. */
export async function apiServerSend<T>(method: "POST" | "PATCH" | "DELETE", path: string, json?: unknown): Promise<T | null> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return null;
    const res = await fetch(`${API_URL}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: json === undefined ? undefined : JSON.stringify(json),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
  } catch {
    return null;
  }
}
