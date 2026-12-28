import Link from "next/link";
import { NyeBackdrop } from "@/components/NyeBackdrop";

export default function NotFound() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      <NyeBackdrop />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-4 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-amber-300/80">
          Brindis 2027
        </p>
        <h1 className="mt-4 text-3xl font-bold text-amber-50">
          Esta página no existe
        </h1>
        <p className="mt-3 text-slate-300">
          Revisá el enlace de la sala o creá la tuya para recibir el 2027 con
          deseos sellados.
        </p>
        <Link
          href="/"
          className="mt-6 rounded-xl bg-amber-300 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-200"
        >
          Crear mi propio brindis
        </Link>
      </div>
    </main>
  );
}
