import { createHash, timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

export function hashAdminToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function getAdminTokenFromRequest(request: Request): string | null {
  const authorization = request.headers.get("authorization");
  if (authorization?.startsWith("Bearer ")) {
    const token = authorization.slice("Bearer ".length).trim();
    if (token) return token;
  }
  const headerToken = request.headers.get("x-admin-token")?.trim();
  return headerToken ? headerToken : null;
}

// Verifica el token contra `room_credentials` (solo se guarda su hash).
// Devuelve el room_id si el token pertenece a la sala indicada, o null.
export async function authenticateRoomAdmin(
  supabase: SupabaseClient,
  slug: string,
  token: string | null,
): Promise<{ room_id: string } | null> {
  if (!token) return null;

  const { data: room, error: roomError } = await supabase
    .from("rooms")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (roomError || !room) return null;

  const { data: credential, error: credentialError } = await supabase
    .from("room_credentials")
    .select("admin_token_hash")
    .eq("room_id", room.id)
    .maybeSingle();
  if (credentialError || !credential) return null;

  const expected = Buffer.from(credential.admin_token_hash, "utf8");
  const provided = Buffer.from(hashAdminToken(token), "utf8");
  if (expected.length !== provided.length) return null;
  if (!timingSafeEqual(expected, provided)) return null;

  return { room_id: room.id };
}
