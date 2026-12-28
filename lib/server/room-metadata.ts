import { createClient } from "@supabase/supabase-js";
import type { RoomOverview } from "../nye";
import type { Database } from "../supabase/types";

// Lectura de servidor para metadata/imágenes OG: usa la clave pública y el
// RPC de solo lectura; nunca expone deseos (el conteo es agregado).
export async function fetchRoomOverview(
  slug: string,
): Promise<RoomOverview | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  try {
    const supabase = createClient<Database>(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    const { data, error } = await supabase.rpc("get_room_overview", {
      p_slug: slug,
    });
    if (error) return null;
    return data?.[0] ?? null;
  } catch {
    return null;
  }
}

export function wishCountLabel(count: number): string {
  return count === 1 ? "1 deseo" : `${count} deseos`;
}

export function formatUnlockLabel(overview: RoomOverview): string {
  try {
    return new Intl.DateTimeFormat("es", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: overview.timezone,
    }).format(new Date(overview.unlock_at));
  } catch {
    return new Date(overview.unlock_at).toLocaleString("es");
  }
}

export function buildRoomShareDescription(
  overview: RoomOverview | null,
): string {
  if (!overview) {
    return "Creá una sala de brindis virtual y compartí un enlace para dejar deseos sellados hasta la medianoche del 1 de enero de 2027.";
  }
  const count = wishCountLabel(overview.wish_count);
  if (overview.is_unlocked) {
    return overview.wish_count === 0
      ? "Todavía no hay deseos en esta sala. Sé la primera persona en brindar por el 2027."
      : `Ya se revelaron: hay ${count} para leer y brindar por el 2027.`;
  }
  if (overview.wish_count === 0) {
    return `Sé la primera persona en dejar un deseo sellado. Se revela el ${formatUnlockLabel(overview)}.`;
  }
  return `Hay ${count} sellados en esta sala. Se revelan el ${formatUnlockLabel(overview)}. Dejá el tuyo antes de la medianoche.`;
}
