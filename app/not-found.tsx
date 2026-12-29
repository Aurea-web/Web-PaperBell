import Link from "next/link";
import { SkyDecor } from "@/components/SkyDecor";

export default function NotFound() {
  return (
    <main className="night-sky relative flex min-h-dvh flex-col overflow-hidden">
      <SkyDecor />
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-2xl flex-col items-center justify-center px-6 text-center">
        <Link
          href="/"
          className="font-serif text-3xl italic tracking-tight text-foreground transition-opacity hover:opacity-85"
        >
          Brindis 2027
        </Link>
        <p className="mt-8 text-xs font-medium tracking-[0.28em] text-primary/90 uppercase">
          Página no encontrada
        </p>
        <h1 className="mt-3 font-serif text-4xl leading-none text-balance text-foreground sm:text-5xl">
          Esta página no existe
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
          Revisá el enlace de la sala o creá la tuya para recibir el 2027 con
          deseos sellados.
        </p>
        <Link
          href="/#crear"
          className="mt-7 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:bg-primary/90"
        >
          Crear mi propio brindis
        </Link>
      </div>
    </main>
  );
}
