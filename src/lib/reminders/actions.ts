"use server";

import { createClient } from "@/lib/supabase/server";
import { createNotification } from "@/lib/notifications/service";

export type DigestResult = { sent: boolean; reason?: "already-sent" | "failed" };

/**
 * Stores a digest the browser built (it knows the viewer's time zone) as an
 * in-app notification. The title carries the date, so asking twice in one day
 * sends once. Delivery by email would hang off this same function.
 */
export async function saveDigest(title: string, body: string): Promise<DigestResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !title || !body) return { sent: false, reason: "failed" };

  const { data: existing } = await supabase
    .from("notifications")
    .select("id")
    .eq("user_id", user.id)
    .eq("type", "digest")
    .eq("title", title.slice(0, 120))
    .limit(1);
  if (existing?.length) return { sent: false, reason: "already-sent" };

  await createNotification(user.id, { type: "digest", title: title.slice(0, 120), body: body.slice(0, 2000), link: "/dashboard" });
  return { sent: true };
}
