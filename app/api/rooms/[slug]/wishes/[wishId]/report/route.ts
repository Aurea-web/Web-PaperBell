import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/supabase/admin";
import {
  checkRateLimit,
  getClientIp,
  hashSubject,
  recordRateEvent,
} from "@/lib/server/rate-limit";

const REASON_MAX_LENGTH = 200;

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string; wishId: string }> },
) {
  const { slug, wishId } = await context.params;

  // El motivo es opcional: un cuerpo vacío también vale como reporte.
  let reason: string | null = null;
  try {
    const parsed: unknown = await request.json().catch(() => ({}));
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const body = parsed as Record<string, unknown>;
      if (body.reason !== undefined && body.reason !== null) {
        if (typeof body.reason !== "string") {
          return jsonError("El motivo no es válido.", 400);
        }
        const trimmed = body.reason.trim();
        if (trimmed.length > REASON_MAX_LENGTH) {
          return jsonError(
            `El motivo no puede superar los ${REASON_MAX_LENGTH} caracteres.`,
            400,
          );
        }
        reason = trimmed.length > 0 ? trimmed : null;
      }
    }
  } catch {
    reason = null;
  }

  const admin = getAdminSupabase();

  try {
    const { data: room, error: roomError } = await admin
      .from("rooms")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    if (roomError) {
      console.error("Error al buscar la sala (reporte):", roomError.message);
      return jsonError("No pudimos encontrar la sala.", 500);
    }
    if (!room) return jsonError("La sala no existe.", 404);

    const { data: wish, error: wishError } = await admin
      .from("wishes")
      .select("id, is_hidden")
      .eq("id", wishId)
      .eq("room_id", room.id)
      .maybeSingle();
    if (wishError) {
      console.error("Error al buscar el deseo (reporte):", wishError.message);
      return jsonError("No pudimos procesar el reporte.", 500);
    }
    // Un deseo oculto se trata como inexistente para el público.
    if (!wish || wish.is_hidden) {
      return jsonError("El deseo no existe.", 404);
    }

    const subjectHash = hashSubject(getClientIp(request));
    const allowed = await checkRateLimit(admin, {
      action: "report_wish",
      subjectHash,
      roomId: room.id,
      windowMs: 10 * 60 * 1000,
      max: 10,
    });
    if (!allowed) {
      return jsonError(
        "Reportaste muchos deseos seguidos. Esperá unos minutos y probá de nuevo.",
        429,
      );
    }

    const { data: report, error: insertError } = await admin
      .from("wish_reports")
      .insert({
        wish_id: wish.id,
        reason,
        reporter_hash: subjectHash,
      })
      .select("id, created_at")
      .single();

    if (insertError) {
      if (
        insertError.code === "23505" ||
        insertError.message?.includes("duplicate key")
      ) {
        return jsonError("Ya reportaste este deseo.", 409);
      }
      console.error("Error al guardar el reporte:", insertError.message);
      return jsonError("No pudimos guardar el reporte. Probá de nuevo.", 500);
    }

    await recordRateEvent(admin, {
      action: "report_wish",
      subjectHash,
      roomId: room.id,
    });

    return NextResponse.json({ report }, { status: 201 });
  } catch (error) {
    console.error("Error inesperado al guardar el reporte:", error);
    return jsonError("No pudimos guardar el reporte. Probá de nuevo.", 500);
  }
}
