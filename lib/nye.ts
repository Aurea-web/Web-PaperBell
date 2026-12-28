export const TITLE_MAX_LENGTH = 80;
export const MESSAGE_MAX_LENGTH = 280;
export const AUTHOR_NAME_MAX_LENGTH = 30;

export const WISH_KINDS = ["firework", "toast", "grape", "sparkler"] as const;
export type WishKind = (typeof WISH_KINDS)[number];

export const WISH_KIND_LABELS: Record<
  WishKind,
  { label: string; icon: string; hint: string }
> = {
  firework: { label: "Fuego artificial", icon: "✦", hint: "Estalla en el cielo" },
  toast: { label: "Copa de brindis", icon: "🥂", hint: "Brinda con todos" },
  grape: { label: "Uva de los deseos", icon: "🍇", hint: "Pide tres deseos" },
  sparkler: { label: "Bengala", icon: "✨", hint: "Brilla en la mesa" },
};

export const SCENES = ["toast", "city", "beach"] as const;
export type Scene = (typeof SCENES)[number];

export const SCENE_LABELS: Record<Scene, string> = {
  toast: "Mesa de brindis",
  city: "Ciudad nocturna",
  beach: "Playa",
};

export const SLUG_MIN_LENGTH = 3;
export const SLUG_MAX_LENGTH = 40;
export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const RESERVED_SLUGS = new Set([
  "api",
  "admin",
  "crear",
  "nueva",
  "nuevo",
  "og",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
  "icon",
  "apple-icon",
  "_next",
]);

export function isValidWishKind(value: unknown): value is WishKind {
  return (
    typeof value === "string" &&
    (WISH_KINDS as readonly string[]).includes(value)
  );
}

export function isValidScene(value: unknown): value is Scene {
  return (
    typeof value === "string" && (SCENES as readonly string[]).includes(value)
  );
}

export function validateSlug(slug: string): string | null {
  if (slug.length < SLUG_MIN_LENGTH || slug.length > SLUG_MAX_LENGTH) {
    return `El enlace debe tener entre ${SLUG_MIN_LENGTH} y ${SLUG_MAX_LENGTH} caracteres.`;
  }
  if (!SLUG_REGEX.test(slug)) {
    return "Usá solo minúsculas, números y guiones (sin guiones al inicio, al final ni repetidos).";
  }
  if (RESERVED_SLUGS.has(slug)) {
    return "Ese enlace está reservado. Elegí otro.";
  }
  return null;
}

export function slugifyTitle(title: string): string {
  const base = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/-+$/g, "");

  if (base.length < SLUG_MIN_LENGTH || RESERVED_SLUGS.has(base)) {
    return "brindis-2027";
  }
  return base;
}

export interface RoomOverview {
  room_id: string;
  slug: string;
  title: string;
  scene: Scene;
  timezone: string;
  unlock_at: string;
  is_open: boolean;
  is_unlocked: boolean;
  server_now: string;
  wish_count: number;
}

export interface Wish {
  id: string;
  room_id: string;
  kind: WishKind;
  content: string;
  author_name: string | null;
  created_at: string;
}

// Vista de administración: incluye deseos ocultos/bloqueados y su conteo de
// reportes. Solo viaja por la API autenticada con el token de la sala.
export interface AdminRoom {
  id: string;
  slug: string;
  title: string;
  scene: Scene;
  timezone: string;
  unlock_at: string;
  is_open: boolean;
  is_unlocked: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminWish extends Wish {
  is_hidden: boolean;
  report_count: number;
}
