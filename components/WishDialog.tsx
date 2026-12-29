"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { WISH_KIND_LABELS, type Wish } from "@/lib/nye";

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

export function WishDialog({
  wish,
  timeZone,
  reported,
  reporting,
  reportBusy,
  reportError,
  reportReason,
  onReportReasonChange,
  onStartReport,
  onCancelReport,
  onSubmitReport,
  onClose,
}: {
  wish: Wish | null;
  timeZone: string;
  reported: boolean;
  reporting: boolean;
  reportBusy: boolean;
  reportError: string | null;
  reportReason: string;
  onReportReasonChange: (value: string) => void;
  onStartReport: () => void;
  onCancelReport: () => void;
  onSubmitReport: () => void;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const isOpen = wish !== null;

  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen, onClose]);

  if (!wish) return null;

  const author = wish.author_name?.trim() || "Anónimo";
  const meta = WISH_KIND_LABELS[wish.kind];

  return (
    <div
      className="dialog-backdrop fixed inset-0 z-40 flex items-center justify-center bg-background/70 p-5 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="wish-dialog-author"
        className="dialog-panel relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-border bg-card px-7 py-9 text-center text-card-foreground shadow-2xl shadow-black/50 sm:px-10"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-full p-1.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          aria-label="Cerrar deseo"
          autoFocus
        >
          <X className="size-5" aria-hidden="true" />
        </button>

        <p className="flex items-center justify-center gap-2 text-xs font-medium tracking-[0.22em] text-primary uppercase">
          <span aria-hidden="true" className="font-emoji text-base">
            {meta?.icon ?? "✦"}
          </span>
          {meta?.label ?? wish.kind}
        </p>

        <p className="mt-5 font-serif text-2xl leading-snug text-balance text-foreground sm:text-3xl">
          {`“${wish.content}”`}
        </p>

        <p
          id="wish-dialog-author"
          className="mt-6 text-sm font-medium tracking-widest text-primary uppercase"
        >
          {author}
        </p>
        <time
          dateTime={wish.created_at}
          className="mt-1 block text-xs text-muted-foreground"
        >
          {formatDateInZone(wish.created_at, timeZone)}
        </time>

        <div className="mt-6 border-t border-border pt-4">
          {reported ? (
            <p className="text-xs text-muted-foreground">
              Gracias, el reporte quedó registrado.
            </p>
          ) : reporting ? (
            <div className="text-left">
              <label
                htmlFor="wish-report-reason"
                className="mb-1.5 block text-xs text-muted-foreground"
              >
                Motivo del reporte (opcional)
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="wish-report-reason"
                  type="text"
                  value={reportReason}
                  maxLength={200}
                  autoFocus
                  onChange={(event) =>
                    onReportReasonChange(event.target.value)
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !reportBusy) {
                      event.preventDefault();
                      onSubmitReport();
                    }
                  }}
                  className="min-w-0 flex-1 rounded-xl border border-input bg-secondary/50 px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/60 focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
                  placeholder="Motivo (opcional)"
                />
                <button
                  type="button"
                  disabled={reportBusy}
                  onClick={onSubmitReport}
                  className="shrink-0 rounded-full border border-destructive/40 bg-destructive/10 px-4 py-2 text-xs font-semibold text-destructive transition hover:bg-destructive/20 disabled:opacity-60"
                >
                  {reportBusy ? "Reportando..." : "Reportar"}
                </button>
                <button
                  type="button"
                  disabled={reportBusy}
                  onClick={onCancelReport}
                  className="shrink-0 rounded-full border border-border px-4 py-2 text-xs font-medium text-muted-foreground transition hover:bg-secondary/60 hover:text-foreground disabled:opacity-60"
                >
                  Cancelar
                </button>
              </div>
              {reportError && (
                <p role="alert" className="mt-2 text-xs text-destructive">
                  {reportError}
                </p>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onStartReport}
              className="text-xs text-muted-foreground underline underline-offset-4 transition hover:text-foreground"
            >
              Reportar este deseo
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
