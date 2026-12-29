"use client";

import { Loader2, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { WISH_KIND_LABELS, type Wish } from "@/lib/nye";
import { BUBBLES_PER_CARD, groupWishesIntoCards } from "@/lib/wish-cards";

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

export function AllWishesDialog({
  open,
  wishes,
  totalCount,
  loading,
  error,
  timeZone,
  onRetry,
  onClose,
}: {
  open: boolean;
  wishes: Wish[];
  totalCount: number;
  loading: boolean;
  error: string | null;
  timeZone: string;
  onRetry: () => void;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = panel.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const cards = groupWishesIntoCards(wishes);
  const total = Math.max(totalCount, wishes.length);
  const totalCards = Math.max(cards.length, Math.ceil(total / BUBBLES_PER_CARD));
  const title =
    total === 1
      ? "El mensaje de tu carta"
      : `Los ${total} mensajes de tu carta`;

  return (
    <div
      className="dialog-backdrop fixed inset-0 z-40 flex items-center justify-center bg-background/70 p-4 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="all-wishes-title"
        className="dialog-panel flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-border bg-card text-card-foreground shadow-2xl shadow-black/50"
      >
        <header className="relative shrink-0 border-b border-border px-6 py-6 pr-14 text-center sm:px-10">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 rounded-full p-1.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            aria-label="Cerrar mensajes de la carta"
            autoFocus
          >
            <X className="size-5" aria-hidden="true" />
          </button>
          <p className="text-xs font-medium tracking-[0.22em] text-primary uppercase">
            Carta abierta
          </p>
          <h2
            id="all-wishes-title"
            className="mt-2 font-serif text-3xl leading-none text-balance text-foreground sm:text-4xl"
          >
            {title}
          </h2>
          <p className="mt-3 text-sm text-muted-foreground">
            {totalCards} {totalCards === 1 ? "carta" : "cartas"} de hasta{" "}
            {BUBBLES_PER_CARD} burbujas cada una
          </p>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8">
          {error && (
            <div
              role="alert"
              className="mb-5 flex flex-col items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-center text-sm text-destructive sm:flex-row sm:justify-between sm:text-left"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={onRetry}
                className="shrink-0 rounded-full border border-destructive/40 px-4 py-1.5 text-xs font-semibold transition hover:bg-destructive/15"
              >
                Reintentar
              </button>
            </div>
          )}

          {cards.length === 0 && !loading ? (
            <p className="rounded-2xl border border-border bg-secondary/40 px-4 py-6 text-center text-sm text-muted-foreground">
              Todavía no hay mensajes en esta carta.
            </p>
          ) : (
            <div className="space-y-7">
              {cards.map((card, cardIndex) => (
                <section
                  key={card[0]?.id ?? cardIndex}
                  aria-labelledby={`wish-card-${cardIndex + 1}`}
                >
                  <div className="mb-3 flex items-baseline justify-between gap-3">
                    <h3
                      id={`wish-card-${cardIndex + 1}`}
                      className="font-serif text-2xl leading-none text-foreground"
                    >
                      Carta {cardIndex + 1}
                    </h3>
                    <span className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
                      {card.length}{" "}
                      {card.length === 1 ? "mensaje" : "mensajes"}
                    </span>
                  </div>
                  <ul className="space-y-3">
                    {card.map((wish) => {
                      const author = wish.author_name?.trim() || "Anónimo";
                      const meta = WISH_KIND_LABELS[wish.kind];
                      return (
                        <li
                          key={wish.id}
                          className="rounded-2xl border border-border/80 bg-secondary/35 p-4 sm:p-5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                            <p className="flex items-center gap-2 text-xs font-medium tracking-[0.16em] text-primary uppercase">
                              <span
                                aria-hidden="true"
                                className="font-emoji text-base tracking-normal"
                              >
                                {meta?.icon ?? "✦"}
                              </span>
                              {meta?.label ?? wish.kind}
                            </p>
                            <time
                              dateTime={wish.created_at}
                              className="text-[11px] text-muted-foreground"
                            >
                              {formatDateInZone(wish.created_at, timeZone)}
                            </time>
                          </div>
                          <p className="mt-3 font-serif text-xl leading-snug text-balance text-foreground">
                            {`“${wish.content}”`}
                          </p>
                          <p className="mt-3 text-xs font-medium tracking-widest text-muted-foreground uppercase">
                            {author}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}

          {loading && (
            <p
              role="status"
              className="mt-5 flex items-center justify-center gap-2 text-sm text-muted-foreground"
            >
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Cargando todos los mensajes...
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
