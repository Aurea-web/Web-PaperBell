import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/supabase/admin";
import {
  authenticateRoomAdmin,
  getAdminTokenFromRequest,
} from "@/lib/server/admin-auth";

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string; wishId: string }> },
) {
  const { slug, wishId } = await context.params;
  const admin = getAdminSupabase();
  const auth = await authenticateRoomAdmin(
    admin,
    slug,
    getAdminTokenFromRequest(request),
  );
  if (!auth) {
    return jsonError("El token de administración no es válido.", 401);
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return jsonError("El cuerpo de la solicitud no es válido.", 400);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return jsonError("El cuerpo de la solicitud no es JSON válido.", 400);
  }

  if (typeof body.is_hidden !== "boolean") {
    return jsonError("El estado de visibilidad no es válido.", 400);
  }

  try {
    const { data: wish, error } = await admin
      .from("wishes")
      .update({ is_hidden: body.is_hidden })
      .eq("id", wishId)
      .eq("room_id", auth.room_id)
      .select("id, room_id, kind, content, author_name, is_hidden, created_at")
      .maybeSingle();

    if (error) {
      console.error("Error al moderar el deseo:", error.message);
      return jsonError("No pudimos actualizar el deseo.", 500);
    }
    if (!wish) return jsonError("El deseo no existe en esta sala.", 404);

    return NextResponse.json({ wish });
  } catch (error) {
    console.error("Error inesperado al moderar el deseo:", error);
    return jsonError("No pudimos actualizar el deseo.", 500);
  }
}
