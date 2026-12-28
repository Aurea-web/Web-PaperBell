"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  SCENE_LABELS,
  WISH_KIND_LABELS,
  type RoomOverview,
  type Wish,
} from "@/lib/nye";
import { getPublicSupabase } from "@/lib/supabase/public";
import { WishForm } from "./WishForm";
import { ShareButton } from "./ShareButton";

const PAGE_SIZE = 50;
// Respaldo mientras la sala está bloqueada y refresco en vivo tras revelar.
const LOCKED_POLL_MS = 30_000;
const LIVE_POLL_MS = 30_000;
// Despertares del timeout de desbloqueo: evita el límite de setTimeout
// (~24,8 días) en salas con desbloqueo lejano.
const UNLOCK_WAKE_MS = 60 * 60 * 1000;

interface OverviewLoadResult {
  data: RoomOverview | null;
  error: string | null;
  notFound: boolean;
}

interface WishesLoadResult {
  data: Wish[];
  error: string | null;
}

async function loadOverview(slug: string): Promise<OverviewLoadResult> {
  try {
    const supabase = getPublicSupabase();
    const { data, error } = await supabase.rpc("get_room_overview", {
      p_slug: slug,
    });
    if (error) throw error;

    const row = data?.[0] ?? null;
    if (!row) {
      return {
        data: null,
        error: "No encontramos esta sala. Revisá el enlace.",
        notFound: true,
      };
    }

    return { data: row, error: null, notFound: false };
  } catch (err) {
    return {
      data: null,
      error:
        err instanceof Error
          ? err.message
          : "No pudimos cargar la sala. Probá de nuevo.",
      notFound: false,
    };
  }
}

async function loadWishes(
  slug: string,
  before?: { created_at: string; id: string },
): Promise<WishesLoadResult> {
  try {
    const supabase = getPublicSupabase();
    const { data, error } = await supabase.rpc("get_unlocked_wishes", {
      p_slug: slug,
      p_limit: PAGE_SIZE,
      p_before_created_at: before?.created_at ?? null,
      p_before_id: before?.id ?? null,
    });
    if (error) throw error;
    return { data: data ?? [], error: null };
  } catch (err) {
    return {
      data: [],
      error:
        err instanceof Error
          ? err.message
          : "No pudimos cargar los deseos. Probá de nuevo.",
    };
  }
}

// fusiona la primera página recién traída (más recientes) con lo ya cargado
// por "Ver más deseos", sin duplicar ids.
function mergeFreshWishes(existing: Wish[], fresh: Wish[]): Wish[] {
  if (existing.length === 0) return fresh;
  const freshIds = new Set(fresh.map((wish) => wish.id));
  return [...fresh, ...existing.filter((wish) => !freshIds.has(wish.id))];
}

function splitRemaining(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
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

export function RoomView({ slug }: { slug: string }) {
  const [overview, setOverview] = useState<RoomOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [wishesLoaded, setWishesLoaded] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [reportBusy, setReportBusy] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportedIds, setReportedIds] = useState<string[]>([]);
  const [serverOffset, setServerOffset] = useState(0);
  const [now, setNow] = useState(0);
  const wishesRef = useRef<Wish[]>([]);

  useEffect(() => {
    wishesRef.current = wishes;
  }, [wishes]);

  const applyOverview = useCallback((result: OverviewLoadResult) => {
    setLoading(false);
    if (result.data) {
      setOverview(result.data);
      setServerOffset(Date.parse(result.data.server_now) - Date.now());
      setNow(Date.now());
      setError(null);
    } else {
      if (result.notFound) setOverview(null);
      setError(result.error ?? "No pudimos cargar la sala.");
    }
  }, []);

  // Refresco silencioso para timeout/polling: si falla, conserva el estado
  // actual y el próximo intento reintenta (sin banner de error).
  const refreshOverview = useCallback(async (): Promise<RoomOverview | null> => {
    const result = await loadOverview(slug);
    if (!result.data) return null;
    setOverview(result.data);
    setServerOffset(Date.parse(result.data.server_now) - Date.now());
    setNow(Date.now());
    setError(null);
    return result.data;
  }, [slug]);

  useEffect(() => {
    let cancelled = false;
    loadOverview(slug).then((result) => {
      if (!cancelled) applyOverview(result);
    });
    return () => {
      cancelled = true;
    };
  }, [slug, applyOverview]);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!overview?.is_unlocked) return;
    let cancelled = false;
    loadWishes(slug).then((result) => {
      if (cancelled) return;
      if (result.error) {
        setFeedError(result.error);
        setWishes([]);
        setHasMore(false);
      } else {
        setFeedError(null);
        setWishes(result.data);
        setHasMore(result.data.length === PAGE_SIZE);
      }
      setWishesLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [overview?.is_unlocked, slug]);

  const overviewIsUnlocked = overview?.is_unlocked ?? false;
  const overviewUnlockAt = overview?.unlock_at;

  // Desbloqueo exacto + respaldo: timeout hasta unlock_at según la hora del
  // servidor, polling periódico y refresco al volver a la pestaña. Revela la
  // sala aunque la pestaña haya quedado abierta antes de la medianoche.
  useEffect(() => {
    if (!overviewUnlockAt || overviewIsUnlocked) return;

    let cancelled = false;
    let timer: number | undefined;

    const scheduleUnlock = () => {
      if (cancelled) return;
      const remaining =
        Date.parse(overviewUnlockAt) - (Date.now() + serverOffset);
      if (remaining <= 0) {
        void refreshOverview();
        return;
      }
      timer = window.setTimeout(
        scheduleUnlock,
        Math.min(remaining, UNLOCK_WAKE_MS),
      );
    };
    scheduleUnlock();

    const interval = window.setInterval(() => {
      void refreshOverview();
    }, LOCKED_POLL_MS);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") void refreshOverview();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [overviewUnlockAt, overviewIsUnlocked, serverOffset, refreshOverview]);

  // En vivo tras revelar: refresca conteo y primera página del feed sin
  // perder las páginas ya cargadas con "Ver más deseos".
  useEffect(() => {
    if (!overviewIsUnlocked) return;

    let cancelled = false;

    const refreshLive = async () => {
      const row = await refreshOverview();
      if (cancelled) return;
      const feed = await loadWishes(slug);
      if (cancelled || feed.error) return;
      const merged = mergeFreshWishes(wishesRef.current, feed.data);
      wishesRef.current = merged;
      setWishes(merged);
      setFeedError(null);
      setWishesLoaded(true);
      setHasMore(
        row
          ? merged.length < row.wish_count
          : feed.data.length === PAGE_SIZE,
      );
    };

    const interval = window.setInterval(() => {
      void refreshLive();
    }, LIVE_POLL_MS);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") void refreshLive();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [overviewIsUnlocked, slug, refreshOverview]);

  const handleSubmitted = useCallback(async () => {
    setOverview((previous) =>
      previous
        ? { ...previous, wish_count: previous.wish_count + 1 }
        : previous,
    );
    if (!overview?.is_unlocked) return;

    const result = await loadWishes(slug);
    if (result.error) {
      setFeedError(result.error);
      return;
    }
    setWishes(result.data);
    setHasMore(result.data.length === PAGE_SIZE);
    setWishesLoaded(true);
  }, [overview?.is_unlocked, slug]);

  async function handleReportSubmit(wishId: string) {
    setReportBusy(true);
    setReportError(null);
    try {
      const response = await fetch(
        `/api/rooms/${encodeURIComponent(slug)}/wishes/${encodeURIComponent(wishId)}/report`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reason: reportReason.trim() || undefined,
          }),
        },
      );
      const payload = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;

      if (response.status === 409) {
        setReportedIds((previous) =>
          previous.includes(wishId) ? previous : [...previous, wishId],
        );
        setReportingId(null);
        setReportReason("");
        return;
      }
      if (!response.ok) {
        setReportError(
          payload?.error ?? "No pudimos guardar el reporte. Probá de nuevo.",
        );
        return;
      }
      setReportedIds((previous) =>
        previous.includes(wishId) ? previous : [...previous, wishId],
      );
      setReportingId(null);
      setReportReason("");
    } catch {
      setReportError("No pudimos conectar con el servidor. Probá de nuevo.");
    } finally {
      setReportBusy(false);
    }
  }

  async function handleLoadMore() {
    const lastWish = wishes[wishes.length - 1];
    if (!lastWish) return;
    setLoadingMore(true);
    const result = await loadWishes(slug, {
      created_at: lastWish.created_at,
      id: lastWish.id,
    });
    if (result.error) {
      setFeedError(result.error);
    } else {
      setFeedError(null);
      setWishes((previous) => [...previous, ...result.data]);
      setHasMore(result.data.length === PAGE_SIZE);
    }
    setLoadingMore(false);
  }

  if (loading) {
    return (
      <div className="relative z-10 mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-4 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-amber-300/80">
          Abriendo la sala
        </p>
        <p className="mt-3 text-slate-300">Preparando la mesa de brindis...</p>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="relative z-10 mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-4 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-amber-300/80">
          Brindis 2027
        </p>
        <h1 className="mt-4 text-3xl font-bold text-amber-50">
          No pudimos abrir esta sala
        </h1>
        <p className="mt-3 text-slate-300">
          {error ?? "No encontramos esta sala. Revisá el enlace."}
        </p>
        <Link
          href="/"
          className="mt-6 rounded-xl bg-amber-300 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-200"
        >
          Crear mi propio brindis
        </Link>
      </div>
    );
  }

  const serverNow =
    now > 0 ? now + serverOffset : Date.parse(overview.server_now);
  const remainingMs = Math.max(0, Date.parse(overview.unlock_at) - serverNow);
  const isRevealed = overview.is_unlocked;
  const countdown = splitRemaining(remainingMs);
  const countdownUnits = [
    { label: "Días", value: countdown.days },
    { label: "Horas", value: countdown.hours },
    { label: "Min", value: countdown.minutes },
    { label: "Seg", value: countdown.seconds },
  ];
  const lastWish = wishes[wishes.length - 1];

  return (
    <div className="relative z-10 mx-auto w-full max-w-5xl px-4 pb-28 pt-6 sm:px-6">
      <header className="flex items-center justify-between gap-4">
        <Link
          href="/"
          className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-200/80 transition hover:text-amber-100"
        >
          Brindis 2027
        </Link>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
          {SCENE_LABELS[overview.scene] ?? SCENE_LABELS.toast}
        </span>
      </header>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </p>
      )}

      <section className="mt-10 text-center sm:mt-14">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-300/80">
          {formatDateInZone(overview.unlock_at, overview.timezone)} ·{" "}
          {overview.timezone}
        </p>
        <h1 className="mt-4 text-4xl font-black tracking-tight text-amber-50 drop-shadow sm:text-6xl">
          {overview.title}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-slate-300 sm:text-lg">
          Un brindis virtual para recibir el 2027. Dejá tu deseo sellado y
          descubrí todos los mensajes cuando den las doce.
        </p>

        {isRevealed ? (
          <div className="mx-auto mt-8 inline-flex flex-col items-center rounded-2xl border border-amber-300/25 bg-amber-300/10 px-6 py-4 backdrop-blur">
            <span className="text-lg font-bold text-amber-100">
              ✦ ¡Feliz Año Nuevo! ✦
            </span>
            <span className="mt-1 text-sm text-slate-300">
              Los deseos ya están sobre la mesa.
            </span>
          </div>
        ) : (
          <div
            className={`nye-countdown mx-auto mt-8 grid max-w-md grid-cols-4 gap-2 sm:gap-3${
              remainingMs <= 60 * 60 * 1000 ? " nye-countdown--urgent" : ""
            }`}
          >
            {countdownUnits.map((unit) => (
              <div
                key={unit.label}
                className="rounded-2xl border border-amber-300/20 bg-slate-950/60 px-2 py-3 backdrop-blur"
              >
                <span className="block text-2xl font-black tabular-nums text-amber-100 sm:text-4xl">
                  {String(unit.value).padStart(2, "0")}
                </span>
                <span className="mt-1 block text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                  {unit.label}
                </span>
              </div>
            ))}
          </div>
        )}

        <p className="mt-5 text-sm text-slate-300">
          {isRevealed
            ? `${overview.wish_count} deseos compartidos`
            : `${overview.wish_count} deseos esperando la medianoche`}
        </p>
        {!isRevealed && overview.wish_count === 0 && (
          <p className="mt-1 text-sm text-amber-200/80">
            Sé la primera persona en dejar un deseo.
          </p>
        )}
        <div className="mt-6 flex justify-center">
          <ShareButton
            urlPath={`/${overview.slug}`}
            title={`${overview.title} · Brindis 2027`}
            text={
              isRevealed
                ? "Mirá los deseos ya revelados para el 2027"
                : "Dejá tu deseo sellado para el 2027"
            }
          />
        </div>
      </section>

      <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <section>
          {overview.is_open ? (
            <WishForm
              slug={overview.slug}
              isUnlocked={overview.is_unlocked}
              onSubmitted={handleSubmitted}
            />
          ) : (
            <div className="rounded-3xl border border-white/10 bg-slate-950/65 p-6 text-center backdrop-blur-xl">
              <p className="text-lg font-bold text-amber-50">
                Esta sala ya no recibe deseos
              </p>
              <p className="mt-2 text-sm text-slate-300">
                El brindis sigue abierto para leer los mensajes compartidos.
              </p>
            </div>
          )}
        </section>

        <section>
          {isRevealed ? (
            <div id="deseos" className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <h2 className="text-xl font-bold text-amber-50">
                  Los deseos
                </h2>
                <span className="text-xs text-slate-400">
                  Más recientes primero
                </span>
              </div>
              {feedError && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
                >
                  {feedError}
                </p>
              )}

              {!wishesLoaded && (
                <p className="rounded-2xl border border-white/10 bg-slate-950/50 p-5 text-sm text-slate-300">
                  Cargando deseos...
                </p>
              )}

              {wishesLoaded && !feedError && wishes.length === 0 && (
                <p className="rounded-2xl border border-white/10 bg-slate-950/50 p-5 text-sm text-slate-300">
                  Todavía no hay deseos revelados. Podés ser la primera persona
                  en brindar.
                </p>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                {wishes.map((wish) => {
                  const meta = WISH_KIND_LABELS[wish.kind];
                  return (
                    <article
                      key={wish.id}
                      className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 backdrop-blur"
                    >
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300/80">
                        <span aria-hidden="true" className="text-base">
                          {meta?.icon ?? "✦"}
                        </span>
                        <span>{meta?.label ?? wish.kind}</span>
                      </div>
                      <p className="mt-2.5 whitespace-pre-wrap break-words text-sm text-amber-50">
                        {wish.content}
                      </p>
                      <footer className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                        <span className="font-semibold text-slate-300">
                          {wish.author_name ?? "Anónimo"}
                        </span>
                        <time dateTime={wish.created_at}>
                          {formatDateInZone(wish.created_at, overview.timezone)}
                        </time>
                      </footer>
                      <div className="mt-3">
                        {reportedIds.includes(wish.id) ? (
                          <p className="text-xs text-slate-500">Reportado</p>
                        ) : reportingId === wish.id ? (
                          <div>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={reportReason}
                                maxLength={200}
                                onChange={(event) =>
                                  setReportReason(event.target.value)
                                }
                                onKeyDown={(event) => {
                                  if (event.key === "Enter" && !reportBusy) {
                                    void handleReportSubmit(wish.id);
                                  }
                                }}
                                className="min-w-0 flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-amber-50 outline-none transition placeholder:text-slate-500 focus:border-amber-300/60"
                                placeholder="Motivo (opcional)"
                              />
                              <button
                                type="button"
                                disabled={reportBusy}
                                onClick={() => void handleReportSubmit(wish.id)}
                                className="shrink-0 rounded-lg border border-rose-300/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-60"
                              >
                                {reportBusy ? "Reportando..." : "Reportar"}
                              </button>
                              <button
                                type="button"
                                disabled={reportBusy}
                                onClick={() => {
                                  setReportingId(null);
                                  setReportReason("");
                                  setReportError(null);
                                }}
                                className="shrink-0 rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/5 disabled:opacity-60"
                              >
                                Cancelar
                              </button>
                            </div>
                            {reportError && (
                              <p
                                role="alert"
                                className="mt-2 text-xs text-rose-300"
                              >
                                {reportError}
                              </p>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setReportingId(wish.id);
                              setReportReason("");
                              setReportError(null);
                            }}
                            className="text-xs text-slate-500 underline underline-offset-2 transition hover:text-slate-300"
                          >
                            Reportar
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              {hasMore && lastWish && (
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => void handleLoadMore()}
                  className="w-full rounded-xl border border-amber-300/25 bg-amber-300/5 px-4 py-2.5 text-sm font-semibold text-amber-100 transition hover:bg-amber-300/10 disabled:opacity-60"
                >
                  {loadingMore ? "Cargando..." : "Ver más deseos"}
                </button>
              )}
            </div>
          ) : (
            <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-5 backdrop-blur-xl sm:p-6">
              <h2 className="text-lg font-bold text-amber-50">
                Cápsulas selladas
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Los mensajes están guardados como cohetes apagados. Se abrirán
                automáticamente cuando la cuenta regresiva llegue a cero.
              </p>
              <div className="nye-capsule-row mt-5 flex flex-wrap gap-2">
                {Array.from({
                  length: Math.min(overview.wish_count, 12),
                }).map((_, index) => (
                  <span
                    key={index}
                    aria-hidden="true"
                    className="nye-capsule"
                  />
                ))}
              </div>
              {overview.wish_count === 0 && (
                <p className="mt-4 text-sm text-slate-400">
                  Todavía no hay cápsulas en esta mesa.
                </p>
              )}
              <div className="mt-6 rounded-2xl border border-amber-300/15 bg-amber-300/5 p-4 text-xs leading-relaxed text-slate-300">
                El desbloqueo se calcula con la hora del servidor y la zona
                horaria de esta sala ({overview.timezone}), no con el reloj de
                tu dispositivo.
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
