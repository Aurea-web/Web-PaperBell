import { NextResponse } from "next/server";
import {
  AUTHOR_NAME_MAX_LENGTH,
  isValidWishKind,
  MESSAGE_MAX_LENGTH,
} from "@/lib/nye";
import { getAdminSupabase } from "@/lib/supabase/admin";
import {
  checkRateLimit,
  getClientIp,
  hashSubject,
  recordRateEvent,
} from "@/lib/server/rate-limit";
import { verifyTurnstile } from "@/lib/server/turnstile";

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;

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

  if (!isValidWishKind(body.kind)) {
    return jsonError("El tipo de deseo no es válido.", 400);
  }
  const kind = body.kind;

  const content =
    typeof body.content === "string" ? body.content.trim() : "";
  if (content.length < 1 || content.length > MESSAGE_MAX_LENGTH) {
    return jsonError(
      `El mensaje debe tener entre 1 y ${MESSAGE_MAX_LENGTH} caracteres.`,
      400,
    );
  }

  let authorName: string | null = null;
  if (body.authorName !== undefined && body.authorName !== null) {
    if (typeof body.authorName !== "string") {
      return jsonError("El nombre no es válido.", 400);
    }
    const trimmed = body.authorName.trim();
    if (trimmed.length > AUTHOR_NAME_MAX_LENGTH) {
      return jsonError(
        `El nombre no puede superar los ${AUTHOR_NAME_MAX_LENGTH} caracteres.`,
        400,
      );
    }
    authorName = trimmed.length > 0 ? trimmed : null;
  }

  const ip = getClientIp(request);
  const turnstileToken =
    typeof body.turnstileToken === "string" ? body.turnstileToken : undefined;

  const turnstileOk = await verifyTurnstile(turnstileToken, ip);
  if (!turnstileOk) {
    return jsonError("No pudimos verificar que seas humano. Intentá de nuevo.", 403);
  }

  const admin = getAdminSupabase();

  try {
    const { data: room, error: roomError } = await admin
      .from("rooms")
      .select("id, is_open")
      .eq("slug", slug)
      .maybeSingle();

    if (roomError) {
      console.error("Error al buscar la sala:", roomError.message);
      return jsonError("No pudimos encontrar la sala.", 500);
    }
    if (!room) {
      return jsonError("La sala no existe.", 404);
    }
    if (!room.is_open) {
      return jsonError("Esta sala ya no recibe deseos.", 403);
    }

    const subjectHash = hashSubject(ip);
    const allowed = await checkRateLimit(admin, {
      action: "submit_wish",
      subjectHash,
      roomId: room.id,
      windowMs: 10 * 60 * 1000,
      max: 10,
    });
    if (!allowed) {
      return jsonError(
        "Enviaste muchos deseos seguidos. Esperá unos minutos y probá de nuevo.",
        429,
      );
    }

    const { data: wish, error: insertError } = await admin
      .from("wishes")
      .insert({
        room_id: room.id,
        kind,
        content,
        author_name: authorName,
      })
      .select("id, kind, content, author_name, created_at")
      .single();

    if (insertError) {
      console.error("Error al guardar el deseo:", insertError.message);
      return jsonError("No pudimos guardar tu deseo. Probá de nuevo.", 500);
    }

    await recordRateEvent(admin, {
      action: "submit_wish",
      subjectHash,
      roomId: room.id,
    });

    return NextResponse.json({ wish }, { status: 201 });
  } catch (error) {
    console.error("Error inesperado al guardar el deseo:", error);
    return jsonError("No pudimos guardar tu deseo. Probá de nuevo.", 500);
  }
}
