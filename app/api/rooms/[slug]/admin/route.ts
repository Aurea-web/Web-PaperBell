import { NextResponse } from "next/server";
import { TITLE_MAX_LENGTH, type AdminWish } from "@/lib/nye";
import { getAdminSupabase } from "@/lib/supabase/admin";
import {
  authenticateRoomAdmin,
  getAdminTokenFromRequest,
} from "@/lib/server/admin-auth";

const ADMIN_WISHES_LIMIT = 200;

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function unauthorized() {
  return jsonError("El token de administración no es válido.", 401);
}

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const admin = getAdminSupabase();
  const auth = await authenticateRoomAdmin(
    admin,
    slug,
    getAdminTokenFromRequest(request),
  );
  if (!auth) return unauthorized();

  try {
    const { data: room, error: roomError } = await admin
      .from("rooms")
      .select("id, slug, title, scene, timezone, unlock_at, is_open, created_at, updated_at")
      .eq("id", auth.room_id)
      .maybeSingle();
    if (roomError) {
      console.error("Error al buscar la sala (admin):", roomError.message);
      return jsonError("No pudimos cargar la sala.", 500);
    }
    if (!room) return jsonError("La sala no existe.", 404);

    const { data: wishes, error: wishesError } = await admin
      .from("wishes")
      .select("id, room_id, kind, content, author_name, is_hidden, created_at")
      .eq("room_id", room.id)
      .order("created_at", { ascending: false })
      .limit(ADMIN_WISHES_LIMIT);
    if (wishesError) {
      console.error("Error al listar deseos (admin):", wishesError.message);
      return jsonError("No pudimos cargar los deseos.", 500);
    }

    const wishRows = wishes ?? [];
    const reportCounts = new Map<string, number>();

    if (wishRows.length > 0) {
      const { data: reports, error: reportsError } = await admin
        .from("wish_reports")
        .select("wish_id")
        .in(
          "wish_id",
          wishRows.map((wish) => wish.id),
        );
      if (reportsError) {
        console.error("Error al contar reportes:", reportsError.message);
        return jsonError("No pudimos cargar los reportes.", 500);
      }
      for (const report of reports ?? []) {
        reportCounts.set(
          report.wish_id,
          (reportCounts.get(report.wish_id) ?? 0) + 1,
        );
      }
    }

    const adminWishes: AdminWish[] = wishRows.map((wish) => ({
      ...wish,
      kind: wish.kind as AdminWish["kind"],
      report_count: reportCounts.get(wish.id) ?? 0,
    }));

    return NextResponse.json({
      room: { ...room, is_unlocked: Date.parse(room.unlock_at) <= Date.now() },
      wishes: adminWishes,
    });
  } catch (error) {
    console.error("Error inesperado en el panel de administración:", error);
    return jsonError("No pudimos cargar el panel. Probá de nuevo.", 500);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const admin = getAdminSupabase();
  const auth = await authenticateRoomAdmin(
    admin,
    slug,
    getAdminTokenFromRequest(request),
  );
  if (!auth) return unauthorized();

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

  const updates: { is_open?: boolean; title?: string } = {};

  if (body.is_open !== undefined) {
    if (typeof body.is_open !== "boolean") {
      return jsonError("El estado de la sala no es válido.", 400);
    }
    updates.is_open = body.is_open;
  }

  if (body.title !== undefined) {
    if (typeof body.title !== "string") {
      return jsonError("El título no es válido.", 400);
    }
    const title = body.title.trim();
    if (title.length < 1 || title.length > TITLE_MAX_LENGTH) {
      return jsonError(
        `El título debe tener entre 1 y ${TITLE_MAX_LENGTH} caracteres.`,
        400,
      );
    }
    updates.title = title;
  }

  if (Object.keys(updates).length === 0) {
    return jsonError("No hay cambios para guardar.", 400);
  }

  try {
    const { data: room, error } = await admin
      .from("rooms")
      .update(updates)
      .eq("id", auth.room_id)
      .select("id, slug, title, scene, timezone, unlock_at, is_open, created_at, updated_at")
      .maybeSingle();

    if (error) {
      console.error("Error al actualizar la sala:", error.message);
      return jsonError("No pudimos guardar los cambios.", 500);
    }
    if (!room) return jsonError("La sala no existe.", 404);

    return NextResponse.json({
      room: { ...room, is_unlocked: Date.parse(room.unlock_at) <= Date.now() },
    });
  } catch (error) {
    console.error("Error inesperado al actualizar la sala:", error);
    return jsonError("No pudimos guardar los cambios.", 500);
  }
}
