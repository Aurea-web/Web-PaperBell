"use client";

import { useState } from "react";
import { SceneStage, useSceneFallback } from "./SceneStage";
import { SiteHeader } from "./SiteHeader";

export function HomeHero() {
  const [open, setOpen] = useState(false);
  const sceneFallback = useSceneFallback();

  return (
    <section className="night-sky relative h-dvh min-h-[38rem] w-full overflow-hidden">
      <SceneStage open={open} onToggle={() => setOpen((value) => !value)} />

      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col">
        <SiteHeader />

        <div className="flex flex-col items-center gap-3 px-6 text-center">
          <p className="text-xs font-medium tracking-[0.28em] text-primary/90 uppercase">
            Mesa de brindis virtual
          </p>
          <h1 className="max-w-4xl font-serif text-5xl leading-[0.95] text-balance text-foreground sm:text-6xl md:text-7xl">
            Un deseo sellado para recibir el{" "}
            <span className="text-primary italic">2027</span>
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-pretty text-muted-foreground md:text-base">
            Creá una sala con tu propio enlace, compartila con quien quieras y
            dejá que cada persona lance su deseo. Todo queda guardado como
            cápsula cerrada hasta la medianoche del 1 de enero.
          </p>
        </div>

        <div className="relative min-h-0 flex-1" />

        <section className="flex flex-col items-center gap-3 px-6 pb-6 text-center md:pb-8">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3">
            <a
              href="#crear-form"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Crear mi brindis
            </a>
            <a
              href="#como-funciona"
              className="rounded-full border border-border bg-card/50 px-6 py-3 text-sm font-medium text-foreground backdrop-blur-md transition hover:bg-card/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Cómo funciona
            </a>
          </div>
          {!sceneFallback && (
            <p className="pointer-events-auto text-sm text-muted-foreground">
              {open
                ? "Cerrá el sobre cuando quieras"
                : "Toca el sobre para abrirlo"}
            </p>
          )}
        </section>
      </div>
    </section>
  );
}
