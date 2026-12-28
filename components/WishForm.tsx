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
      className="rounded-3xl border border-amber-300/20 bg-slate-950/65 p-5 shadow-xl shadow-black/30 backdrop-blur-xl sm:p-6"
    >
      <h2 className="text-lg font-bold text-amber-50">Dejá tu deseo</h2>
      <p className="mt-1 text-sm text-slate-300">
        {isUnlocked
          ? "Tu deseo aparecerá ahora mismo en la mesa."
          : "Tu deseo quedará sellado y se revelará a la medianoche."}
      </p>

      <div className="mt-5">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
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
                className={`rounded-xl border px-3 py-2.5 text-left transition ${
                  selected
                    ? "border-amber-300/70 bg-amber-300/15 text-amber-50"
                    : "border-white/10 bg-white/5 text-slate-300 hover:border-amber-300/30"
                }`}
              >
                <span className="block text-base" aria-hidden="true">
                  {meta.icon}
                </span>
                <span className="mt-1 block text-xs font-semibold leading-tight">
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
          className="mb-1.5 block text-sm font-semibold text-slate-200"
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
          className="w-full resize-y rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-amber-50 outline-none transition placeholder:text-slate-500 focus:border-amber-300/60"
          placeholder="Que el 2027 venga con salud, abrazos y mucho brindis..."
        />
        <p className="mt-1 text-right text-xs text-slate-400">
          {content.length}/{MESSAGE_MAX_LENGTH}
        </p>
      </div>

      <div className="mt-4">
        <label
          htmlFor="wish-author"
          className="mb-1.5 block text-sm font-semibold text-slate-200"
        >
          Tu nombre{" "}
          <span className="font-normal text-slate-400">(opcional)</span>
        </label>
        <input
          id="wish-author"
          type="text"
          maxLength={AUTHOR_NAME_MAX_LENGTH}
          value={authorName}
          onChange={(event) => setAuthorName(event.target.value)}
          className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-amber-50 outline-none transition placeholder:text-slate-500 focus:border-amber-300/60"
          placeholder="Anónimo"
        />
      </div>

      <div className="mt-5">
        <TurnstileWidget key={turnstileKey} onToken={setTurnstileToken} />
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </p>
      )}

      {success && (
        <div className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          <p role="status">Tu deseo quedó lanzado ✦</p>
          <div className="mt-3 border-t border-emerald-300/20 pt-3">
            <p className="font-semibold text-emerald-100">
              ¿Te gustó esta cápsula?
            </p>
            <p className="mt-0.5 text-emerald-200/90">
              Creá tu propia sala, compartila con quien quieras y recibí
              deseos hasta la medianoche.
            </p>
            <Link
              href="/#crear"
              className="mt-3 inline-block rounded-lg bg-amber-300 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-amber-200"
            >
              Crear mi propia sala
            </Link>
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-5 w-full rounded-xl bg-gradient-to-r from-amber-300 to-yellow-200 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? "Lanzando deseo..." : "Lanzar deseo"}
      </button>
    </form>
  );
}
