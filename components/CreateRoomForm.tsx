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

const INPUT_CLASS =
  "w-full rounded-xl border border-input bg-secondary/50 px-4 py-3 text-foreground outline-none transition placeholder:text-muted-foreground/60 focus:border-primary/60 focus:ring-2 focus:ring-primary/15";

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
      className="shrink-0 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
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
      <div className="rounded-3xl border border-primary/25 bg-card/65 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-8">
        <p className="text-xs font-medium tracking-[0.22em] text-primary uppercase">
          Sala creada
        </p>
        <h2 className="mt-2 font-serif text-3xl leading-none text-foreground">
          {result.room.title}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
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
            <p className="mb-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Enlace público
            </p>
            <div className="flex items-center gap-2 rounded-xl border border-border bg-secondary/50 p-2">
              <code className="min-w-0 flex-1 truncate px-2 text-sm text-primary">
                {publicUrl}
              </code>
              <CopyButton value={publicUrl} label="Copiar" />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Enlace de administración (guardalo, no se vuelve a mostrar)
            </p>
            <div className="flex items-center gap-2 rounded-xl border border-border bg-secondary/50 p-2">
              <code className="min-w-0 flex-1 truncate px-2 text-sm text-foreground/85">
                {adminUrl}
              </code>
              <CopyButton value={adminUrl} label="Copiar" />
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a
            href={publicUrl}
            className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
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
            className="rounded-full border border-border px-4 py-2.5 text-sm font-medium text-foreground/90 transition hover:bg-secondary/60"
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
      className="rounded-3xl border border-border bg-card/60 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-8"
    >
      <h2 className="font-serif text-3xl leading-none text-foreground">
        Armá tu brindis virtual
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Creá una sala con su propio enlace. Los deseos quedan sellados hasta la
        medianoche del 1 de enero.
      </p>

      <div className="mt-6 space-y-5">
        <div>
          <label
            htmlFor="room-title"
            className="mb-1.5 block text-sm font-medium text-foreground/90"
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
            className={INPUT_CLASS}
            placeholder="Brindis 2027"
          />
        </div>

        <div>
          <label
            htmlFor="room-slug"
            className="mb-1.5 block text-sm font-medium text-foreground/90"
          >
            Enlace personalizado{" "}
            <span className="font-normal text-muted-foreground">
              (opcional)
            </span>
          </label>
          <div className="flex items-center gap-2 rounded-xl border border-input bg-secondary/50 px-4 focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/15">
            <span className="text-sm text-muted-foreground">/</span>
            <input
              id="room-slug"
              type="text"
              maxLength={SLUG_MAX_LENGTH}
              value={slug}
              onChange={(event) =>
                setSlug(event.target.value.toLowerCase().replace(/\s+/g, "-"))
              }
              className="min-w-0 flex-1 bg-transparent py-3 text-foreground outline-none placeholder:text-muted-foreground/60"
              placeholder="brindis-2027"
            />
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            Solo minúsculas, números y guiones. Si lo dejás vacío, se genera
            desde el título.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="room-timezone"
              className="mb-1.5 block text-sm font-medium text-foreground/90"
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
              className={INPUT_CLASS}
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
              className="mb-1.5 block text-sm font-medium text-foreground/90"
            >
              Desbloqueo (hora local)
            </label>
            <input
              id="room-unlock"
              type="datetime-local"
              required
              value={unlockLocal}
              onChange={(event) => setUnlockLocal(event.target.value)}
              className={`${INPUT_CLASS} [color-scheme:dark]`}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-primary/15 bg-primary/5 px-4 py-3">
          <p className="text-sm font-semibold text-foreground">
            Escena: {SCENE_LABELS.toast}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            Copas, luces cálidas y un cielo nocturno para recibir el 2027.
          </p>
        </div>

        <TurnstileWidget key={turnstileKey} onToken={setTurnstileToken} />

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Creando sala..." : "Crear mi brindis"}
        </button>
      </div>
    </form>
  );
}
