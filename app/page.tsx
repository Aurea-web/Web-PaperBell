import { NyeBackdrop } from "@/components/NyeBackdrop";
import { CreateRoomForm } from "@/components/CreateRoomForm";

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      <NyeBackdrop />
      <div className="relative z-10 mx-auto w-full max-w-5xl px-4 pb-28 pt-8 sm:px-6 sm:pt-12">
        <header className="flex items-center justify-between gap-4">
          <span className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-200/85">
            Brindis 2027
          </span>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
            Cápsula del tiempo de Año Nuevo
          </span>
        </header>

        <section className="mt-12 grid items-start gap-10 lg:mt-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
          <div className="text-center lg:text-left">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-300/80">
              Mesa de brindis virtual
            </p>
            <h1 className="mt-4 text-4xl font-black leading-tight tracking-tight text-amber-50 drop-shadow sm:text-5xl lg:text-6xl">
              Un deseo sellado para recibir el{" "}
              <span className="nye-gold-text">2027</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg lg:mx-0">
              Creá una sala con tu propio enlace, compartila con quien quieras
              y dejá que cada persona lance su deseo. Todo queda guardado como
              cápsula cerrada hasta las 00:00 del 1 de enero.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-2 lg:justify-start">
              {[
                "Sin cuentas ni contraseñas",
                "Enlace personalizado",
                "Desbloqueo por zona horaria",
                "Deseos anónimos opcionales",
              ].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-amber-300/15 bg-amber-300/5 px-3 py-1.5 text-xs font-medium text-amber-100/90"
                >
                  {item}
                </span>
              ))}
            </div>

            <div className="mt-10 hidden rounded-3xl border border-white/10 bg-slate-950/45 p-5 backdrop-blur lg:block">
              <p className="text-sm font-semibold text-amber-100">
                Cómo funciona
              </p>
              <ol className="mt-3 space-y-2 text-sm text-slate-300">
                <li>1. Elegí el enlace y la zona horaria de tu brindis.</li>
                <li>
                  2. Compartilo: cada visitante elige un fuego artificial, una
                  copa, una uva o una bengala.
                </li>
                <li>
                  3. A la medianoche (hora de tu sala) se abren todos los
                  mensajes a la vez.
                </li>
              </ol>
            </div>
          </div>

          <div id="crear" className="scroll-mt-8">
            <CreateRoomForm />
          </div>
        </section>

        <footer className="mt-16 text-center text-xs text-slate-500">
          Los mensajes son de quienes los escriben. Podés reportar u ocultar
          contenido desde el enlace de administración de tu sala.
        </footer>
      </div>
    </main>
  );
}
