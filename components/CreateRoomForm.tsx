"use client";

import { useSyncExternalStore, useState } from "react";
import {
  SCENE_LABELS,
  SLUG_MAX_LENGTH,
  TITLE_MAX_LENGTH,
} from "@/lib/nye";
import { TurnstileWidget } from "./TurnstileWidget";
import { ShareButton } from "./ShareButton";

const subscribeTimeZone = () => () => {};

function getClientTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

function getServerTimeZone(): string {
  return "UTC";
}

interface CreatedRoom {
  id: string;
  slug: string;
  title: string;
  scene: string;
  timezone: string;
  unlock_at: string;
  is_open: boolean;
  created_at: string;
}

interface CreatedResult {
  room: CreatedRoom;
  adminToken: string;
}

const COMMON_TIMEZONES = [
  "America/Argentina/Buenos_Aires",
  "America/Montevideo",
  "America/Santiago",
  "America/Bogota",
  "America/Lima",
  "America/Mexico_City",
  "America/Caracas",
  "America/New_York",
  "Europe/Madrid",
  "UTC",
];

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="shrink-0 rounded-lg border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-xs font-semibold text-amber-100 transition hover:bg-amber-300/20"
    >
      {copied ? "Copiado" : label}
    </button>
  );
}

export function CreateRoomForm() {
  const [title, setTitle] = useState("Brindis 2027");
  const [slug, setSlug] = useState("");
  const detectedTimezone = useSyncExternalStore(
    subscribeTimeZone,
    getClientTimeZone,
    getServerTimeZone,
  );
  const [timezoneOverride, setTimezoneOverride] = useState<string | null>(null);
  const timezone = timezoneOverride ?? detectedTimezone;
  const [unlockLocal, setUnlockLocal] = useState("2027-01-01T00:00");
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileKey, setTurnstileKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CreatedResult | null>(null);

  function resetTurnstile() {
    setTurnstileToken(null);
    setTurnstileKey((key) => key + 1);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug: slug.trim() || undefined,
          timezone,
          unlockLocal,
          scene: "toast",
          turnstileToken: turnstileToken ?? undefined,
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | { error?: string }
        | CreatedResult
        | null;

      if (!response.ok) {
        setError(
          payload && "error" in payload && payload.error
            ? payload.error
            : "No pudimos crear la sala. Probá de nuevo.",
        );
        return;
      }

      if (!payload || !("room" in payload) || !("adminToken" in payload)) {
        setError("La respuesta del servidor no fue la esperada.");
        return;
      }

      setResult(payload);
    } catch {
      setError("No pudimos conectar con el servidor. Probá de nuevo.");
    } finally {
      setSubmitting(false);
      resetTurnstile();
    }
  }

  if (result) {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const publicUrl = `${origin}/${result.room.slug}`;
    const adminUrl = `${origin}/${result.room.slug}/admin#token=${encodeURIComponent(result.adminToken)}`;

    return (
      <div className="rounded-3xl border border-amber-300/25 bg-slate-950/70 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-300">
          Sala creada
        </p>
        <h2 className="mt-2 text-2xl font-bold text-amber-50">
          {result.room.title}
        </h2>
        <p className="mt-2 text-sm text-slate-300">
          Compartí el enlace público. Los deseos se revelarán el{" "}
          {new Intl.DateTimeFormat("es", {
            dateStyle: "long",
            timeStyle: "short",
            timeZone: result.room.timezone,
          }).format(new Date(result.room.unlock_at))}{" "}
          ({result.room.timezone}).
        </p>

        <div className="mt-6 space-y-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Enlace público
            </p>
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-2">
              <code className="min-w-0 flex-1 truncate px-2 text-sm text-amber-100">
                {publicUrl}
              </code>
              <CopyButton value={publicUrl} label="Copiar" />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Enlace de administración (guardalo, no se vuelve a mostrar)
            </p>
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-2">
              <code className="min-w-0 flex-1 truncate px-2 text-sm text-slate-300">
                {adminUrl}
              </code>
              <CopyButton value={adminUrl} label="Copiar" />
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={publicUrl}
            className="rounded-xl bg-amber-300 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-200"
          >
            Ver mi brindis
          </a>
          <ShareButton
            urlPath={`/${result.room.slug}`}
            title={`${result.room.title} · Brindis 2027`}
            text="Dejá tu deseo sellado para el 2027"
            label="Compartir enlace"
          />
          <button
            type="button"
            onClick={() => setResult(null)}
            className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/5"
          >
            Crear otra sala
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-white/10 bg-slate-950/70 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-8"
    >
      <h2 className="text-xl font-bold text-amber-50">
        Armá tu brindis virtual
      </h2>
      <p className="mt-1 text-sm text-slate-300">
        Creá una sala con su propio enlace. Los deseos quedan sellados hasta la
        medianoche del 1 de enero.
      </p>

      <div className="mt-6 space-y-5">
        <div>
          <label
            htmlFor="room-title"
            className="mb-1.5 block text-sm font-semibold text-slate-200"
          >
            Título de la sala
          </label>
          <input
            id="room-title"
            type="text"
            required
            maxLength={TITLE_MAX_LENGTH}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-amber-50 outline-none transition placeholder:text-slate-500 focus:border-amber-300/60"
            placeholder="Brindis 2027"
          />
        </div>

        <div>
          <label
            htmlFor="room-slug"
            className="mb-1.5 block text-sm font-semibold text-slate-200"
          >
            Enlace personalizado{" "}
            <span className="font-normal text-slate-400">(opcional)</span>
          </label>
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 focus-within:border-amber-300/60">
            <span className="text-sm text-slate-500">/</span>
            <input
              id="room-slug"
              type="text"
              maxLength={SLUG_MAX_LENGTH}
              value={slug}
              onChange={(event) =>
                setSlug(event.target.value.toLowerCase().replace(/\s+/g, "-"))
              }
              className="min-w-0 flex-1 bg-transparent py-3 text-amber-50 outline-none placeholder:text-slate-500"
              placeholder="brindis-2027"
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            Solo minúsculas, números y guiones. Si lo dejás vacío, se genera
            desde el título.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="room-timezone"
              className="mb-1.5 block text-sm font-semibold text-slate-200"
            >
              Zona horaria
            </label>
            <input
              id="room-timezone"
              type="text"
              list="common-timezones"
              required
              value={timezone}
              onChange={(event) => setTimezoneOverride(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-amber-50 outline-none transition placeholder:text-slate-500 focus:border-amber-300/60"
              placeholder="America/Argentina/Buenos_Aires"
            />
            <datalist id="common-timezones">
              {COMMON_TIMEZONES.map((zone) => (
                <option key={zone} value={zone} />
              ))}
            </datalist>
          </div>

          <div>
            <label
              htmlFor="room-unlock"
              className="mb-1.5 block text-sm font-semibold text-slate-200"
            >
              Desbloqueo (hora local)
            </label>
            <input
              id="room-unlock"
              type="datetime-local"
              required
              value={unlockLocal}
              onChange={(event) => setUnlockLocal(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-amber-50 outline-none transition [color-scheme:dark] focus:border-amber-300/60"
            />
          </div>
        </div>

        <div className="rounded-xl border border-amber-300/15 bg-amber-300/5 px-4 py-3">
          <p className="text-sm font-semibold text-amber-100">
            Escena: {SCENE_LABELS.toast}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            Copas, luces cálidas y un cielo nocturno para recibir el 2027.
          </p>
        </div>

        <TurnstileWidget key={turnstileKey} onToken={setTurnstileToken} />

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-gradient-to-r from-amber-300 to-yellow-200 px-5 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Creando sala..." : "Crear mi brindis"}
        </button>
      </div>
    </form>
  );
}
