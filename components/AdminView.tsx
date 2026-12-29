"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  WISH_KIND_LABELS,
  type AdminRoom,
  type AdminWish,
} from "@/lib/nye";

type AdminFilter = "all" | "visible" | "hidden" | "reported";

const subscribeToken = () => () => {};

const INPUT_CLASS =
  "w-full rounded-xl border border-input bg-secondary/50 px-4 py-3 text-foreground outline-none transition placeholder:text-muted-foreground/60 focus:border-primary/60 focus:ring-2 focus:ring-primary/15";

function storageKey(slug: string): string {
  return `nye-admin:${slug}`;
}

function readStoredToken(slug: string): string | null {
  try {
    const match = /token=([^&]+)/.exec(window.location.hash);
    if (match?.[1]) return decodeURIComponent(match[1]);
    return window.sessionStorage.getItem(storageKey(slug));
  } catch {
    return null;
  }
}

function formatDateInZone(iso: string, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("es", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone,
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toLocaleString("es");
  }
}

export function AdminView({ slug }: { slug: string }) {
  const storedToken = useSyncExternalStore(
    subscribeToken,
    () => readStoredToken(slug),
    () => null,
  );
  const [manualToken, setManualToken] = useState<string | null>(null);
  const token = manualToken ?? storedToken;

  const [tokenInput, setTokenInput] = useState("");
  const [room, setRoom] = useState<AdminRoom | null>(null);
  const [wishes, setWishes] = useState<AdminWish[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [filter, setFilter] = useState<AdminFilter>("all");
  const [busyRoom, setBusyRoom] = useState(false);
  const [busyWishId, setBusyWishId] = useState<string | null>(null);

  // El token viene en el fragmento (#token=...): se guarda solo en esta
  // pestaña (sessionStorage) y se quita de la URL visible.
  useEffect(() => {
    try {
      const match = /token=([^&]+)/.exec(window.location.hash);
      if (match?.[1]) {
        window.sessionStorage.setItem(
          storageKey(slug),
          decodeURIComponent(match[1]),
        );
        window.history.replaceState(null, "", window.location.pathname);
      }
    } catch {
      // Sin sessionStorage el token del fragmento ya quedó en memoria.
    }
  }, [slug]);

  const loadPanel = useCallback(
    async (activeToken: string) => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(
          `/api/rooms/${encodeURIComponent(slug)}/admin`,
          {
            headers: { Authorization: `Bearer ${activeToken}` },
          },
        );
        const payload = (await response.json().catch(() => null)) as
          | { error?: string; room?: AdminRoom; wishes?: AdminWish[] }
          | null;

        if (response.status === 401) {
          try {
            window.sessionStorage.removeItem(storageKey(slug));
          } catch {
            // Ignora si no hay storage disponible.
          }
          setManualToken(null);
          setRoom(null);
          setWishes([]);
          setError(
            "El token de administración no es válido. Pegá el token correcto para ingresar.",
          );
          return;
        }

        if (!response.ok || !payload?.room || !payload.wishes) {
          setError(
            payload?.error ?? "No pudimos cargar el panel. Probá de nuevo.",
          );
          return;
        }

        setRoom(payload.room);
        setWishes(payload.wishes);
      } catch {
        setError("No pudimos conectar con el servidor. Probá de nuevo.");
      } finally {
        setLoading(false);
      }
    },
    [slug],
  );

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void loadPanel(token);
    });
    return () => {
      cancelled = true;
    };
  }, [token, loadPanel]);

  async function handleManualSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = tokenInput.trim();
    if (!value) return;
    try {
      window.sessionStorage.setItem(storageKey(slug), value);
    } catch {
      // El token igual queda en memoria para esta vista.
    }
    setManualToken(value);
  }

  async function handleToggleOpen() {
    if (!token || !room) return;
    setBusyRoom(true);
    setActionError(null);
    try {
      const response = await fetch(
        `/api/rooms/${encodeURIComponent(slug)}/admin`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ is_open: !room.is_open }),
        },
      );
      const payload = (await response.json().catch(() => null)) as
        | { error?: string; room?: AdminRoom }
        | null;
      if (!response.ok || !payload?.room) {
        setActionError(
          payload?.error ?? "No pudimos actualizar la sala. Probá de nuevo.",
        );
        return;
      }
      setRoom(payload.room);
    } catch {
      setActionError("No pudimos conectar con el servidor. Probá de nuevo.");
    } finally {
      setBusyRoom(false);
    }
  }

  async function handleToggleHidden(wish: AdminWish) {
    if (!token) return;
    setBusyWishId(wish.id);
    setActionError(null);
    try {
      const response = await fetch(
        `/api/rooms/${encodeURIComponent(slug)}/admin/wishes/${encodeURIComponent(wish.id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ is_hidden: !wish.is_hidden }),
        },
      );
      const payload = (await response.json().catch(() => null)) as
        | { error?: string; wish?: { id: string; is_hidden: boolean } }
        | null;
      if (!response.ok || !payload?.wish) {
        setActionError(
          payload?.error ?? "No pudimos actualizar el deseo. Probá de nuevo.",
        );
        return;
      }
      setWishes((previous) =>
        previous.map((item) =>
          item.id === payload.wish!.id
            ? { ...item, is_hidden: payload.wish!.is_hidden }
            : item,
        ),
      );
    } catch {
      setActionError("No pudimos conectar con el servidor. Probá de nuevo.");
    } finally {
      setBusyWishId(null);
    }
  }

  const filteredWishes = wishes.filter((wish) => {
    if (filter === "visible") return !wish.is_hidden;
    if (filter === "hidden") return wish.is_hidden;
    if (filter === "reported") return wish.report_count > 0;
    return true;
  });

  const hiddenCount = wishes.filter((wish) => wish.is_hidden).length;
  const reportedCount = wishes.filter((wish) => wish.report_count > 0).length;
  const isLocked = room !== null && !room.is_unlocked;

  return (
    <div className="relative z-10 mx-auto w-full max-w-4xl px-6 pb-24 pt-6 sm:px-8">
      <header className="flex items-center justify-between gap-4 py-5">
        <Link
          href="/"
          className="font-serif text-2xl italic tracking-tight text-foreground transition-opacity hover:opacity-85 md:text-3xl"
        >
          Brindis 2027
        </Link>
        <Link
          href={`/${slug}`}
          className="rounded-full border border-border bg-card/50 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur-md transition hover:text-foreground"
        >
          Ver sala pública
        </Link>
      </header>

      <section className="mt-6">
        <p className="text-xs font-medium tracking-[0.28em] text-primary/90 uppercase">
          Panel de administración
        </p>
        <h1 className="mt-3 font-serif text-4xl leading-[0.95] text-balance text-foreground sm:text-5xl">
          {room?.title ?? "Administrar sala"}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Moderá los deseos de <code className="text-primary">/{slug}</code>:
          ocultar no borra el mensaje, solo lo retira de la vista pública.
        </p>
      </section>

      {error && (
        <p
          role="alert"
          className="mt-6 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}

      {!token ? (
        <form
          onSubmit={handleManualSubmit}
          className="mt-8 rounded-3xl border border-border bg-card/60 p-6 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-8"
        >
          <h2 className="font-serif text-2xl leading-none text-foreground">
            Ingresar con tu token
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Pegá el token de administración que recibiste al crear la sala (el
            que viene después de <code className="text-primary">#token=</code>{" "}
            en tu enlace privado).
          </p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <input
              type="password"
              value={tokenInput}
              onChange={(event) => setTokenInput(event.target.value)}
              className={`${INPUT_CLASS} min-w-0 flex-1`}
              placeholder="Token de administración"
              autoComplete="off"
            />
            <button
              type="submit"
              className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:bg-primary/90"
            >
              Ingresar
            </button>
          </div>
        </form>
      ) : loading && !room ? (
        <p className="mt-8 rounded-2xl border border-border bg-card/50 p-5 text-sm text-muted-foreground backdrop-blur-md">
          Cargando el panel...
        </p>
      ) : room ? (
        <>
          <div className="mt-8 rounded-3xl border border-border bg-card/60 p-5 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="text-sm text-muted-foreground">
                <p>
                  <span className="font-semibold text-foreground">Estado:</span>{" "}
                  {room.is_open
                    ? "Abierta a nuevos deseos"
                    : "Cerrada a nuevos deseos"}
                </p>
                <p className="mt-1">
                  <span className="font-semibold text-foreground">
                    Desbloqueo:
                  </span>{" "}
                  {formatDateInZone(room.unlock_at, room.timezone)} (
                  {room.timezone})
                </p>
                <p className="mt-1">
                  <span className="font-semibold text-foreground">Deseos:</span>{" "}
                  {wishes.length} en total · {hiddenCount} ocultos ·{" "}
                  {reportedCount} con reportes
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleOpen}
                disabled={busyRoom}
                className="rounded-full border border-primary/30 bg-primary/10 px-4 py-2.5 text-sm font-medium text-primary transition hover:bg-primary/20 disabled:opacity-60"
              >
                {busyRoom
                  ? "Guardando..."
                  : room.is_open
                    ? "Cerrar sala a deseos"
                    : "Abrir sala a deseos"}
              </button>
            </div>
            {isLocked && (
              <p className="mt-4 rounded-2xl border border-primary/15 bg-primary/5 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
                La sala todavía está bloqueada: ves todos los deseos porque sos
                admin. El público recién los verá tras el desbloqueo.
              </p>
            )}
          </div>

          {actionError && (
            <p
              role="alert"
              className="mt-5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              {actionError}
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-3xl leading-none text-foreground">
              Deseos
            </h2>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              Mostrar
              <select
                value={filter}
                onChange={(event) =>
                  setFilter(event.target.value as AdminFilter)
                }
                className="rounded-xl border border-input bg-secondary/70 px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-primary/60"
              >
                <option value="all">Todos</option>
                <option value="visible">Visibles</option>
                <option value="hidden">Ocultos</option>
                <option value="reported">Con reportes</option>
              </select>
            </label>
          </div>

          {filteredWishes.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-border bg-card/50 p-5 text-sm text-muted-foreground backdrop-blur-md">
              No hay deseos para mostrar con este filtro.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {filteredWishes.map((wish) => {
                const meta = WISH_KIND_LABELS[wish.kind];
                const busy = busyWishId === wish.id;
                return (
                  <article
                    key={wish.id}
                    className="rounded-2xl border border-border bg-card/60 p-4 backdrop-blur-md"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wider text-primary uppercase">
                      <span aria-hidden="true" className="font-emoji text-base">
                        {meta?.icon ?? "✦"}
                      </span>
                      <span>{meta?.label ?? wish.kind}</span>
                      {wish.is_hidden && (
                        <span className="rounded-full border border-destructive/40 bg-destructive/10 px-2 py-0.5 text-[10px] font-bold tracking-normal text-destructive normal-case">
                          Oculto
                        </span>
                      )}
                      {wish.report_count > 0 && (
                        <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-bold tracking-normal text-primary normal-case">
                          {wish.report_count}{" "}
                          {wish.report_count === 1 ? "reporte" : "reportes"}
                        </span>
                      )}
                    </div>
                    <p className="mt-2.5 text-sm break-words whitespace-pre-wrap text-foreground">
                      {wish.content}
                    </p>
                    <footer className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
                      <span>
                        <span className="font-medium text-foreground/90">
                          {wish.author_name ?? "Anónimo"}
                        </span>{" "}
                        ·{" "}
                        <time dateTime={wish.created_at}>
                          {formatDateInZone(wish.created_at, room.timezone)}
                        </time>
                      </span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleToggleHidden(wish)}
                        className="rounded-full border border-border px-3.5 py-1.5 font-medium text-foreground/90 transition hover:bg-secondary/60 disabled:opacity-60"
                      >
                        {busy
                          ? "Guardando..."
                          : wish.is_hidden
                            ? "Mostrar"
                            : "Ocultar"}
                      </button>
                    </footer>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
