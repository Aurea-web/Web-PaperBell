import { createHmac } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return (
    request.headers.get("x-real-ip")?.trim() ??
    request.headers.get("cf-connecting-ip")?.trim() ??
    "unknown"
  );
}

export function hashSubject(subject: string): string {
  const secret =
    process.env.RATE_LIMIT_SECRET ??
    process.env.SUPABASE_SECRET_KEY ??
    process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!secret) {
    throw new Error("Falta configurar el secreto para el rate limit.");
  }

  return createHmac("sha256", secret).update(subject).digest("hex");
}

interface RateLimitOptions {
  action: "create_room" | "submit_wish" | "report_wish";
  subjectHash: string;
  windowMs: number;
  max: number;
  roomId?: string;
}

export async function checkRateLimit(
  supabase: SupabaseClient,
  options: RateLimitOptions,
): Promise<boolean> {
  const since = new Date(Date.now() - options.windowMs).toISOString();

  let query = supabase
    .from("wish_rate_events")
    .select("id", { count: "exact", head: true })
    .eq("action", options.action)
    .eq("subject_hash", options.subjectHash)
    .gte("created_at", since);

  if (options.roomId) {
    query = query.eq("room_id", options.roomId);
  }

  const { count, error } = await query;
  if (error) throw error;

  return (count ?? 0) < options.max;
}

export async function recordRateEvent(
  supabase: SupabaseClient,
  input: {
    action: "create_room" | "submit_wish" | "report_wish";
    subjectHash: string;
    roomId?: string;
  },
): Promise<void> {
  const { error } = await supabase.from("wish_rate_events").insert({
    action: input.action,
    subject_hash: input.subjectHash,
    room_id: input.roomId ?? null,
  });

  if (error) {
    console.error("No se pudo registrar el evento de rate limit:", error.message);
  }
}
