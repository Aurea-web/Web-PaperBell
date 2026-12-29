"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { SCENE_LABELS, type RoomOverview, type Wish } from "@/lib/nye";
import { getPublicSupabase } from "@/lib/supabase/public";
import { AllWishesDialog } from "./AllWishesDialog";
import { BubbleField } from "./BubbleField";
import { SceneStage, useSceneFallback } from "./SceneStage";
import { ShareButton } from "./ShareButton";
import { SkyDecor } from "./SkyDecor";
import { WishDialog } from "./WishDialog";
import { WishForm } from "./WishForm";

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
  const sceneFallback = useSceneFallback();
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
  const [selectedWishId, setSelectedWishId] = useState<string | null>(null);
  const [allWishesOpen, setAllWishesOpen] = useState(false);
  const [allWishesLoading, setAllWishesLoading] = useState(false);
  const [allWishesError, setAllWishesError] = useState<string | null>(null);
  const [feedVersion, setFeedVersion] = useState(0);
  const [serverOffset, setServerOffset] = useState(0);
  const [now, setNow] = useState(0);
  const wishesRef = useRef<Wish[]>([]);
  const hasMoreRef = useRef(false);
  const loadingMoreRef = useRef(false);
  const allWishesLoadingRef = useRef(false);

  useEffect(() => {
    wishesRef.current = wishes;
  }, [wishes]);

  useEffect(() => {
    hasMoreRef.current = hasMore;
  }, [hasMore]);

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
        wishesRef.current = [];
        setHasMore(false);
        hasMoreRef.current = false;
      } else {
        setFeedError(null);
        setWishes(result.data);
        wishesRef.current = result.data;
        const nextHasMore = result.data.length === PAGE_SIZE;
        setHasMore(nextHasMore);
        hasMoreRef.current = nextHasMore;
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
      const nextHasMore = row
        ? merged.length < row.wish_count
        : feed.data.length === PAGE_SIZE;
      hasMoreRef.current = nextHasMore;
      setHasMore(nextHasMore);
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
    wishesRef.current = result.data;
    const nextHasMore = result.data.length === PAGE_SIZE;
    hasMoreRef.current = nextHasMore;
    setHasMore(nextHasMore);
    setWishesLoaded(true);
    setFeedVersion((version) => version + 1);
  }, [overview?.is_unlocked, slug]);

  const openWish = useCallback((wish: Wish) => {
    setSelectedWishId(wish.id);
    setReportingId(null);
    setReportReason("");
    setReportError(null);
  }, []);

  const closeWishDialog = useCallback(() => {
    setSelectedWishId(null);
    setReportingId(null);
    setReportReason("");
    setReportError(null);
  }, []);

  const handleSceneToggle = useCallback(() => {
    const target = document.getElementById("form-deseo");
    if (!target) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }, []);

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

  const handleLoadMore = useCallback(async () => {
    if (loadingMoreRef.current) return;
    const current = wishesRef.current;
    const lastWish = current[current.length - 1];
    if (!lastWish) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    const result = await loadWishes(slug, {
      created_at: lastWish.created_at,
      id: lastWish.id,
    });
    if (result.error) {
      setFeedError(result.error);
    } else {
      setFeedError(null);
      const seen = new Set(current.map((wish) => wish.id));
      const next = [
        ...current,
        ...result.data.filter((wish) => !seen.has(wish.id)),
      ];
      wishesRef.current = next;
      setWishes(next);
      const nextHasMore = result.data.length === PAGE_SIZE;
      hasMoreRef.current = nextHasMore;
      setHasMore(nextHasMore);
      setWishesLoaded(true);
    }
    loadingMoreRef.current = false;
    setLoadingMore(false);
  }, [slug]);

  const handleNeedMore = useCallback(() => {
    void handleLoadMore();
  }, [handleLoadMore]);

  const loadAllWishes = useCallback(async () => {
    if (allWishesLoadingRef.current) return;
    allWishesLoadingRef.current = true;
    setAllWishesLoading(true);
    setAllWishesError(null);
    try {
      let loaded = wishesRef.current;
      let more =
        loaded.length === 0 ||
        hasMore ||
        loaded.length < (overview?.wish_count ?? loaded.length);
      let cursor =
        loaded.length > 0
          ? {
              created_at: loaded[loaded.length - 1].created_at,
              id: loaded[loaded.length - 1].id,
            }
          : undefined;
      let guard = 0;
      while (more && guard < 100) {
        guard += 1;
        const result = await loadWishes(slug, cursor);
        if (result.error) {
          setAllWishesError(result.error);
          return;
        }
        const seen = new Set(loaded.map((wish) => wish.id));
        const fresh = result.data.filter((wish) => !seen.has(wish.id));
        loaded = [...loaded, ...fresh];
        wishesRef.current = loaded;
        setWishes(loaded);
        more = result.data.length === PAGE_SIZE;
        const last = loaded[loaded.length - 1];
        cursor = last
          ? { created_at: last.created_at, id: last.id }
          : undefined;
        if (!cursor) more = false;
      }
      hasMoreRef.current = more;
      setHasMore(more);
      setFeedError(null);
      setWishesLoaded(true);
    } finally {
      allWishesLoadingRef.current = false;
      setAllWishesLoading(false);
    }
  }, [hasMore, overview?.wish_count, slug]);

  const openAllWishes = useCallback(() => {
    setAllWishesOpen(true);
    setAllWishesError(null);
    void loadAllWishes();
  }, [loadAllWishes]);

  const closeAllWishes = useCallback(() => {
    setAllWishesOpen(false);
  }, []);

  const retryAllWishes = useCallback(() => {
    setAllWishesError(null);
    void loadAllWishes();
  }, [loadAllWishes]);

  if (loading) {
    return (
      <div className="night-sky relative flex min-h-dvh flex-col overflow-hidden">
        <SkyDecor />
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
          <p className="font-serif text-4xl italic text-foreground">Brindis 2027</p>
          <p className="mt-4 text-xs font-medium tracking-[0.28em] text-primary/90 uppercase">
            Abriendo la sala
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Preparando la mesa de brindis...
          </p>
        </div>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="night-sky relative flex min-h-dvh flex-col overflow-hidden">
        <SkyDecor />
        <div className="relative z-10 mx-auto flex min-h-dvh max-w-2xl flex-col items-center justify-center px-6 text-center">
          <Link
            href="/"
            className="font-serif text-3xl italic tracking-tight text-foreground"
          >
            Brindis 2027
          </Link>
          <p className="mt-8 text-xs font-medium tracking-[0.28em] text-primary/90 uppercase">
            Sala no disponible
          </p>
          <h1 className="mt-3 font-serif text-4xl leading-none text-balance text-foreground sm:text-5xl">
            No pudimos abrir esta sala
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            {error ?? "No encontramos esta sala. Revisá el enlace."}
          </p>
          <Link
            href="/#crear"
            className="mt-7 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:bg-primary/90"
          >
            Crear mi propio brindis
          </Link>
        </div>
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
  const urgent = remainingMs <= 60 * 60 * 1000;
  const selectedWish = selectedWishId
    ? (wishes.find((wish) => wish.id === selectedWishId) ?? null)
    : null;
  const wishCountLabel = `${overview.wish_count} ${
    overview.wish_count === 1 ? "deseo" : "deseos"
  }`;

  return (
    <>
      <section className="night-sky relative h-dvh min-h-[38rem] w-full overflow-hidden">
        <SceneStage open={isRevealed} onToggle={handleSceneToggle} />

        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col">
          <header className="pointer-events-auto flex items-center justify-between gap-4 px-6 py-5 md:px-10">
            <Link
              href="/"
              className="font-serif text-2xl italic tracking-tight text-foreground transition-opacity hover:opacity-85 md:text-3xl"
            >
              Brindis 2027
            </Link>
            <span className="rounded-full border border-border bg-card/50 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur-md">
              {SCENE_LABELS[overview.scene] ?? SCENE_LABELS.toast}
            </span>
          </header>

          {error && (
            <p
              role="alert"
              className="pointer-events-auto mx-6 mb-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-center text-sm text-destructive"
            >
              {error}
            </p>
          )}

          <section className="flex flex-col items-center gap-2 px-6 text-center">
            <p className="text-[11px] font-medium tracking-[0.24em] text-primary/90 uppercase sm:text-xs">
              {formatDateInZone(overview.unlock_at, overview.timezone)} ·{" "}
              {overview.timezone}
            </p>
            <h1 className="max-w-3xl font-serif text-4xl leading-[0.95] text-balance text-foreground sm:text-5xl md:text-6xl">
              {overview.title}
            </h1>

            {isRevealed ? (
              <p className="text-xs text-muted-foreground sm:text-sm">
                <span className="font-medium text-primary">
                  ¡Feliz Año Nuevo!
                </span>{" "}
                · {wishCountLabel}{" "}
                {overview.wish_count === 1 ? "compartido" : "compartidos"}
              </p>
            ) : (
              <>
                <p className="hidden max-w-xl text-sm leading-relaxed text-pretty text-muted-foreground sm:block">
                  Un brindis virtual para recibir el 2027. Dejá tu deseo sellado
                  y descubrí todos los mensajes cuando den las doce.
                </p>
                <div className="mt-2 grid w-full max-w-sm grid-cols-4 gap-2">
                  {countdownUnits.map((unit) => (
                    <div
                      key={unit.label}
                      className={`rounded-2xl border px-2 py-2 backdrop-blur-md sm:py-2.5 ${
                        urgent
                          ? "border-primary/50 bg-primary/10 motion-safe:animate-pulse"
                          : "border-border bg-card/50"
                      }`}
                    >
                      <span className="block font-serif text-3xl leading-none tabular-nums text-foreground sm:text-4xl">
                        {String(unit.value).padStart(2, "0")}
                      </span>
                      <span className="mt-1 block text-[10px] font-medium tracking-widest text-muted-foreground uppercase">
                        {unit.label}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  {wishCountLabel}{" "}
                  {overview.wish_count === 1
                    ? "esperando la medianoche"
                    : "esperando la medianoche"}
                  {overview.wish_count === 0 &&
                    " · Sé la primera persona en dejar un deseo."}
                </p>
              </>
            )}
          </section>

          {isRevealed ? (
            <>
              <div className="relative min-h-0 flex-1">
                {feedError && (
                  <p
                    role="alert"
                    className="pointer-events-auto absolute inset-x-4 top-2 z-20 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-center text-sm text-destructive"
                  >
                    {feedError}
                  </p>
                )}

                {!wishesLoaded && !feedError && (
                  <div className="flex h-full items-center justify-center px-6">
                    <p className="rounded-full border border-border bg-card/50 px-4 py-2 text-sm text-muted-foreground backdrop-blur-md">
                      Cargando deseos...
                    </p>
                  </div>
                )}

                {wishesLoaded && !feedError && wishes.length === 0 && (
                  <div className="flex h-full items-center justify-center px-6">
                    <p className="max-w-sm rounded-3xl border border-border bg-card/50 p-5 text-sm leading-relaxed text-muted-foreground backdrop-blur-md">
                      Todavía no hay deseos revelados. Podés ser la primera
                      persona en brindar.
                    </p>
                  </div>
                )}

                {wishesLoaded && wishes.length > 0 && (
                  <BubbleField
                    key={feedVersion}
                    wishes={wishes}
                    totalCount={overview.wish_count}
                    paused={selectedWishId !== null || allWishesOpen}
                    hasMore={hasMore}
                    loadingMore={loadingMore}
                    onNeedMore={handleNeedMore}
                    onSelect={openWish}
                  />
                )}
              </div>

              <section className="pointer-events-auto flex flex-wrap items-center justify-center gap-3 px-6 pb-6 text-center md:pb-8">
                {overview.is_open ? (
                  <a
                    href="#form-deseo"
                    className="rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:bg-primary/90"
                  >
                    Dejá tu deseo
                  </a>
                ) : (
                  <span className="rounded-full border border-border bg-card/50 px-4 py-2.5 text-xs text-muted-foreground backdrop-blur-md">
                    Esta sala ya no recibe deseos
                  </span>
                )}
                <ShareButton
                  urlPath={`/${overview.slug}`}
                  title={`${overview.title} · Brindis 2027`}
                  text="Mirá los deseos ya revelados para el 2027"
                />
                {wishesLoaded && overview.wish_count > 0 && (
                  <button
                    type="button"
                    onClick={openAllWishes}
                    className="pointer-events-auto basis-full text-center text-sm font-medium text-foreground underline decoration-foreground/50 underline-offset-4 transition-colors hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                  >
                    {overview.wish_count === 1
                      ? "Leer el mensaje de tu carta"
                      : `Leer los ${overview.wish_count} mensajes de tu carta`}
                  </button>
                )}
              </section>
            </>
          ) : (
            <>
              <div className="relative min-h-0 flex-1" />
              <section className="pointer-events-auto flex flex-wrap items-center justify-center gap-3 px-6 pb-6 text-center md:pb-8">
                {overview.is_open ? (
                  <a
                    href="#form-deseo"
                    className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:bg-primary/90"
                  >
                    Dejá tu deseo
                  </a>
                ) : (
                  <span className="rounded-full border border-border bg-card/50 px-4 py-2.5 text-xs text-muted-foreground backdrop-blur-md">
                    Esta sala ya no recibe deseos
                  </span>
                )}
                <ShareButton
                  urlPath={`/${overview.slug}`}
                  title={`${overview.title} · Brindis 2027`}
                  text="Dejá tu deseo sellado para el 2027"
                />
                {!sceneFallback && overview.is_open && (
                  <p className="w-full text-xs text-muted-foreground sm:hidden">
                    Toca el sobre para escribir tu deseo
                  </p>
                )}
              </section>
            </>
          )}
        </div>
      </section>

      <section
        id="form-deseo"
        className="night-sky relative scroll-mt-0 border-t border-border/70"
      >
        <SkyDecor />
        <div className="relative z-10 mx-auto grid w-full max-w-5xl gap-8 px-6 py-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-10 lg:py-20">
          <div>
            {overview.is_open ? (
              <WishForm
                slug={overview.slug}
                isUnlocked={overview.is_unlocked}
                onSubmitted={handleSubmitted}
              />
            ) : (
              <div className="rounded-3xl border border-border bg-card/60 p-6 text-center backdrop-blur-xl sm:p-8">
                <p className="font-serif text-2xl leading-tight text-foreground">
                  Esta sala ya no recibe deseos
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  El brindis sigue abierto para leer los mensajes compartidos.
                </p>
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <div className="rounded-3xl border border-border bg-card/50 p-6 backdrop-blur-md">
              <h2 className="font-serif text-2xl leading-none text-foreground">
                {isRevealed ? "Sobre esta sala" : "Cápsulas selladas"}
              </h2>
              {isRevealed ? (
                <>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {overview.wish_count === 0
                      ? "Todavía no hay deseos compartidos en esta cápsula."
                      : `${wishCountLabel} ${
                          overview.wish_count === 1
                            ? "compartido"
                            : "compartidos"
                        } para recibir el 2027.`}
                  </p>
                  <p className="mt-4 rounded-2xl border border-primary/15 bg-primary/5 p-4 text-xs leading-relaxed text-muted-foreground">
                    Los deseos se revelaron el{" "}
                    {formatDateInZone(overview.unlock_at, overview.timezone)} (
                    {overview.timezone}).
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Los mensajes están guardados como cartas selladas. Se abrirán
                    automáticamente cuando la cuenta regresiva llegue a cero.
                  </p>
                  {overview.wish_count > 0 ? (
                    <div className="mt-5 flex flex-wrap justify-center gap-2">
                      {Array.from({
                        length: Math.min(overview.wish_count, 12),
                      }).map((_, index) => (
                        <span
                          key={index}
                          aria-hidden="true"
                          className="inline-block h-8 w-2 rounded-full bg-gradient-to-b from-primary/90 via-primary/50 to-transparent shadow-[0_0_14px_var(--primary)]"
                        />
                      ))}
                    </div>
                  ) : (
                    <p className="mt-4 text-sm text-muted-foreground">
                      Todavía no hay cápsulas en esta mesa.
                    </p>
                  )}
                  <div className="mt-6 rounded-2xl border border-primary/15 bg-primary/5 p-4 text-xs leading-relaxed text-muted-foreground">
                    El desbloqueo se calcula con la hora del servidor y la zona
                    horaria de esta sala ({overview.timezone}), no con el reloj
                    de tu dispositivo.
                  </div>
                </>
              )}
            </div>

            <div className="rounded-3xl border border-border bg-card/40 p-6 text-center backdrop-blur-md">
              <p className="font-serif text-2xl leading-tight text-balance text-foreground">
                ¿Te gusta esta cápsula?
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Creá tu propia sala, compartila con quien quieras y recibí deseos
                hasta la medianoche.
              </p>
              <Link
                href="/#crear"
                className="mt-4 inline-block rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
              >
                Crear mi propia sala
              </Link>
            </div>
          </aside>
        </div>
      </section>

      <WishDialog
        wish={selectedWish}
        timeZone={overview.timezone}
        reported={selectedWish ? reportedIds.includes(selectedWish.id) : false}
        reporting={
          selectedWish !== null && reportingId === selectedWish.id
        }
        reportBusy={reportBusy}
        reportError={reportError}
        reportReason={reportReason}
        onReportReasonChange={setReportReason}
        onStartReport={() => {
          if (!selectedWish) return;
          setReportingId(selectedWish.id);
          setReportReason("");
          setReportError(null);
        }}
        onCancelReport={() => {
          setReportingId(null);
          setReportReason("");
          setReportError(null);
        }}
        onSubmitReport={() => {
          if (!selectedWish || reportBusy) return;
          void handleReportSubmit(selectedWish.id);
        }}
        onClose={closeWishDialog}
      />

      <AllWishesDialog
        open={allWishesOpen}
        wishes={wishes}
        totalCount={overview.wish_count}
        loading={allWishesLoading}
        error={allWishesError}
        timeZone={overview.timezone}
        onRetry={retryAllWishes}
        onClose={closeAllWishes}
      />
    </>
  );
}
