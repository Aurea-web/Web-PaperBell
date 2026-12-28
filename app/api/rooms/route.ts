import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import {
  isValidScene,
  SLUG_MAX_LENGTH,
  slugifyTitle,
  TITLE_MAX_LENGTH,
  validateSlug,
} from "@/lib/nye";
import { getAdminSupabase } from "@/lib/supabase/admin";
import {
  checkRateLimit,
  getClientIp,
  hashSubject,
  recordRateEvent,
} from "@/lib/server/rate-limit";
import { zonedLocalToUtc } from "@/lib/server/timezone";
import { verifyTurnstile } from "@/lib/server/turnstile";

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function buildSuffixedSlug(base: string, suffix: number): string {
  const tail = `-${suffix}`;
  const trimmed = base.slice(0, SLUG_MAX_LENGTH - tail.length).replace(/-+$/g, "");
  return `${trimmed}${tail}`;
}

export async function POST(request: Request) {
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

  const rawTitle = typeof body.title === "string" ? body.title.trim() : "";
  if (rawTitle.length < 1 || rawTitle.length > TITLE_MAX_LENGTH) {
    return jsonError(
      `El título debe tener entre 1 y ${TITLE_MAX_LENGTH} caracteres.`,
      400,
    );
  }

  const timezone =
    typeof body.timezone === "string" ? body.timezone.trim() : "";
  if (!timezone) {
    return jsonError("Elegí una zona horaria válida.", 400);
  }

  const unlockLocal =
    typeof body.unlockLocal === "string" ? body.unlockLocal.trim() : "";
  if (!unlockLocal) {
    return jsonError("Elegí la fecha y hora de desbloqueo.", 400);
  }

  let unlockAt: string;
  try {
    unlockAt = zonedLocalToUtc(unlockLocal, timezone);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Fecha de desbloqueo inválida.";
    return jsonError(message, 400);
  }

  const sceneRaw = body.scene ?? "toast";
  if (!isValidScene(sceneRaw)) {
    return jsonError("La escena elegida no es válida.", 400);
  }
  const scene = sceneRaw;

  const rawSlug = typeof body.slug === "string" ? body.slug.trim() : "";
  const explicitSlug = rawSlug.length > 0;
  let slug = explicitSlug ? rawSlug.toLowerCase() : slugifyTitle(rawTitle);

  if (explicitSlug) {
    const validationError = validateSlug(slug);
    if (validationError) return jsonError(validationError, 400);
  } else if (validateSlug(slug)) {
    slug = "brindis-2027";
  }

  const ip = getClientIp(request);
  const turnstileToken =
    typeof body.turnstileToken === "string" ? body.turnstileToken : undefined;

  const turnstileOk = await verifyTurnstile(turnstileToken, ip);
  if (!turnstileOk) {
    return jsonError("No pudimos verificar que seas humano. Intentá de nuevo.", 403);
  }

  const admin = getAdminSupabase();
  const subjectHash = hashSubject(ip);

  try {
    const allowed = await checkRateLimit(admin, {
      action: "create_room",
      subjectHash,
      windowMs: 60 * 60 * 1000,
      max: 5,
    });
    if (!allowed) {
      return jsonError(
        "Creaste demasiadas salas en la última hora. Probá de nuevo más tarde.",
        429,
      );
    }

    let createdRoom:
      | {
          id: string;
          slug: string;
          title: string;
          scene: string;
          timezone: string;
          unlock_at: string;
          is_open: boolean;
          created_at: string;
        }
      | null = null;
    let finalSlug = slug;

    for (let attempt = 0; attempt < 6; attempt += 1) {
      const { data, error } = await admin
        .from("rooms")
        .insert({
          slug: finalSlug,
          title: rawTitle,
          scene,
          timezone,
          unlock_at: unlockAt,
        })
        .select(
          "id, slug, title, scene, timezone, unlock_at, is_open, created_at",
        )
        .single();

      if (!error && data) {
        createdRoom = data;
        break;
      }

      const isUniqueConflict =
        error?.code === "23505" || error?.message?.includes("duplicate key");

      if (!isUniqueConflict) {
        console.error("Error al crear la sala:", error?.message);
        return jsonError("No pudimos crear la sala. Probá de nuevo.", 500);
      }

      if (explicitSlug) {
        return jsonError("Ese enlace ya está en uso. Elegí otro.", 409);
      }

      finalSlug = buildSuffixedSlug(slug, attempt + 2);
      const validationError = validateSlug(finalSlug);
      if (validationError) {
        return jsonError("No pudimos generar un enlace disponible.", 409);
      }
    }

    if (!createdRoom) {
      return jsonError("No pudimos generar un enlace disponible.", 409);
    }

    const adminToken = randomBytes(32).toString("base64url");
    const adminTokenHash = createHash("sha256")
      .update(adminToken)
      .digest("hex");

    const { error: credentialError } = await admin
      .from("room_credentials")
      .insert({
        room_id: createdRoom.id,
        admin_token_hash: adminTokenHash,
      });

    if (credentialError) {
      console.error(
        "Error al guardar la credencial de la sala:",
        credentialError.message,
      );
      await admin.from("rooms").delete().eq("id", createdRoom.id);
      return jsonError("No pudimos crear la sala. Probá de nuevo.", 500);
    }

    await recordRateEvent(admin, {
      action: "create_room",
      subjectHash,
      roomId: createdRoom.id,
    });

    return NextResponse.json(
      { room: createdRoom, adminToken },
      { status: 201 },
    );
  } catch (error) {
    console.error("Error inesperado al crear la sala:", error);
    return jsonError("No pudimos crear la sala. Probá de nuevo.", 500);
  }
}
