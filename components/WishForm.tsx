"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AUTHOR_NAME_MAX_LENGTH,
  MESSAGE_MAX_LENGTH,
  WISH_KINDS,
  WISH_KIND_LABELS,
  type WishKind,
} from "@/lib/nye";
import { TurnstileWidget } from "./TurnstileWidget";

const INPUT_CLASS =
  "w-full rounded-xl border border-input bg-secondary/50 px-4 py-3 text-foreground outline-none transition placeholder:text-muted-foreground/60 focus:border-primary/60 focus:ring-2 focus:ring-primary/15";

export function WishForm({
  slug,
  isUnlocked,
  onSubmitted,
}: {
  slug: string;
  isUnlocked: boolean;
  onSubmitted: (kind: WishKind) => void | Promise<void>;
}) {
  const [kind, setKind] = useState<WishKind>("toast");
  const [content, setContent] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileKey, setTurnstileKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  function resetTurnstile() {
    setTurnstileToken(null);
    setTurnstileKey((key) => key + 1);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(false);
    setSubmitting(true);

    try {
      const response = await fetch(`/api/rooms/${encodeURIComponent(slug)}/wishes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          content,
          authorName: authorName.trim() || undefined,
          turnstileToken: turnstileToken ?? undefined,
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;

      if (!response.ok) {
        setError(
          payload?.error ?? "No pudimos guardar tu deseo. Probá de nuevo.",
        );
        return;
      }

      setContent("");
      setSuccess(true);
      await onSubmitted(kind);
    } catch {
      setError("No pudimos conectar con el servidor. Probá de nuevo.");
    } finally {
      setSubmitting(false);
      resetTurnstile();
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-border bg-card/60 p-6 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-7"
    >
      <h2 className="font-serif text-2xl leading-none text-foreground">
        Dejá tu deseo
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {isUnlocked
          ? "Tu deseo aparecerá ahora mismo en la mesa."
          : "Tu deseo quedará sellado y se revelará a la medianoche."}
      </p>

      <div className="mt-5">
        <p className="mb-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
          Elegí tu símbolo
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {WISH_KINDS.map((option) => {
            const selected = kind === option;
            const meta = WISH_KIND_LABELS[option];
            return (
              <button
                key={option}
                type="button"
                aria-pressed={selected}
                onClick={() => setKind(option)}
                className={`rounded-xl border px-3 py-2.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  selected
                    ? "border-primary/70 bg-primary/15 text-foreground shadow-[0_0_22px_-10px_var(--primary)]"
                    : "border-border bg-secondary/50 text-muted-foreground hover:border-primary/30 hover:text-foreground"
                }`}
              >
                <span className="font-emoji block text-lg" aria-hidden="true">
                  {meta.icon}
                </span>
                <span className="mt-1 block text-xs leading-tight font-semibold">
                  {meta.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5">
        <label
          htmlFor="wish-content"
          className="mb-1.5 block text-sm font-medium text-foreground/90"
        >
          Tu mensaje para 2027
        </label>
        <textarea
          id="wish-content"
          required
          rows={3}
          maxLength={MESSAGE_MAX_LENGTH}
          value={content}
          onChange={(event) => setContent(event.target.value)}
          className={`${INPUT_CLASS} resize-y`}
          placeholder="Que el 2027 venga con salud, abrazos y mucho brindis..."
        />
        <p className="mt-1 text-right text-xs text-muted-foreground">
          {content.length}/{MESSAGE_MAX_LENGTH}
        </p>
      </div>

      <div className="mt-4">
        <label
          htmlFor="wish-author"
          className="mb-1.5 block text-sm font-medium text-foreground/90"
        >
          Tu nombre{" "}
          <span className="font-normal text-muted-foreground">(opcional)</span>
        </label>
        <input
          id="wish-author"
          type="text"
          maxLength={AUTHOR_NAME_MAX_LENGTH}
          value={authorName}
          onChange={(event) => setAuthorName(event.target.value)}
          className={INPUT_CLASS}
          placeholder="Anónimo"
        />
      </div>

      <div className="mt-5">
        <TurnstileWidget key={turnstileKey} onToken={setTurnstileToken} />
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}

      {success && (
        <div className="mt-4 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-4 text-sm text-foreground">
          <p role="status" className="font-medium text-primary">
            Tu deseo quedó lanzado ✦
          </p>
          <div className="mt-3 border-t border-primary/20 pt-3">
            <p className="font-semibold text-foreground">
              ¿Te gustó esta cápsula?
            </p>
            <p className="mt-0.5 leading-relaxed text-muted-foreground">
              Creá tu propia sala, compartila con quien quieras y recibí deseos
              hasta la medianoche.
            </p>
            <Link
              href="/#crear"
              className="mt-3 inline-block rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              Crear mi propia sala
            </Link>
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-5 w-full rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? "Lanzando deseo..." : "Lanzar deseo"}
      </button>
    </form>
  );
}
