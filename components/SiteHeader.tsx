"use client";

import { CircleHelp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export function SiteHeader() {
  const [helpOpen, setHelpOpen] = useState(false);

  return (
    <header className="pointer-events-auto relative flex items-center justify-between gap-4 px-6 py-5 md:px-10">
      <Link
        href="/"
        className="font-serif text-2xl italic tracking-tight text-foreground transition-opacity hover:opacity-85 md:text-3xl"
      >
        Brindis 2027
      </Link>
      <nav className="flex items-center gap-5 text-sm font-medium text-foreground/80">
        <button
          type="button"
          onClick={() => setHelpOpen((value) => !value)}
          aria-expanded={helpOpen}
          aria-controls="help-panel"
          className="rounded-full transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <CircleHelp className="size-5" aria-hidden="true" />
          <span className="sr-only">Ayuda</span>
        </button>
        <span className="tracking-wider text-muted-foreground">ES</span>
      </nav>
      {helpOpen && (
        <div
          id="help-panel"
          className="absolute top-16 right-6 z-30 w-72 rounded-2xl border border-border bg-card/90 p-4 text-sm leading-relaxed text-card-foreground shadow-2xl shadow-black/40 backdrop-blur md:right-10"
        >
          <p className="font-semibold text-foreground">Cómo funciona</p>
          <p className="mt-1 text-muted-foreground">
            Creá una sala, compartí el enlace y cada persona dejará su deseo
            sellado. A la medianoche del 1 de enero (hora de tu sala) se abren
            todos juntos.
          </p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-medium text-primary">
            <a
              href="#crear-form"
              onClick={() => setHelpOpen(false)}
              className="underline underline-offset-4"
            >
              Crear mi brindis
            </a>
            <a
              href="#como-funciona"
              onClick={() => setHelpOpen(false)}
              className="underline underline-offset-4"
            >
              Ver pasos
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
