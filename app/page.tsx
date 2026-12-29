import { CreateRoomForm } from "@/components/CreateRoomForm";
import { HomeHero } from "@/components/HomeHero";
import { SkyDecor } from "@/components/SkyDecor";

const FEATURES = [
  "Sin cuentas ni contraseñas",
  "Enlace personalizado",
  "Desbloqueo por zona horaria",
  "Deseos anónimos opcionales",
];

export default function Home() {
  return (
    <main className="night-sky relative min-h-screen overflow-hidden">
      <HomeHero />

      <section
        id="crear"
        className="night-sky relative border-t border-border/70"
      >
        <SkyDecor />
        <div className="relative z-10 mx-auto grid w-full max-w-6xl gap-12 px-6 py-20 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:gap-16 lg:py-28">
          <div id="como-funciona" className="scroll-mt-8">
            <p className="text-xs font-medium tracking-[0.28em] text-primary/90 uppercase">
              Cápsula del tiempo de Año Nuevo
            </p>
            <h2 className="mt-4 font-serif text-4xl leading-[0.95] text-balance text-foreground sm:text-5xl">
              Armá tu brindis virtual
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
              Creá una sala con su propio enlace y compartila con quien quieras.
              Cada invitado deja su deseo sellado y, cuando llega la medianoche
              en tu zona horaria, todos los mensajes se revelan juntos.
            </p>

            <div className="mt-7 flex flex-wrap gap-2">
              {FEATURES.map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-primary/15 bg-primary/5 px-3 py-1.5 text-xs font-medium text-foreground/90"
                >
                  {item}
                </span>
              ))}
            </div>

            <div className="mt-10 rounded-3xl border border-border bg-card/50 p-6 backdrop-blur-md">
              <p className="text-sm font-semibold text-foreground">
                Cómo funciona
              </p>
              <ol className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground">
                <li className="flex gap-3">
                  <span className="font-serif text-lg leading-none text-primary italic">
                    01
                  </span>
                  <span>
                    Elegí el enlace, la zona horaria y el momento de desbloqueo
                    de tu brindis.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="font-serif text-lg leading-none text-primary italic">
                    02
                  </span>
                  <span>
                    Compartí el enlace: cada visitante elige un fuego
                    artificial, una copa, una uva o una bengala y deja su deseo.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="font-serif text-lg leading-none text-primary italic">
                    03
                  </span>
                  <span>
                    A la medianoche (hora de tu sala) los deseos aparecen como
                    burbujas bajo el cielo para leerlos y compartirlos.
                  </span>
                </li>
              </ol>
            </div>
          </div>

          <div id="crear-form" className="scroll-mt-8">
            <CreateRoomForm />
          </div>
        </div>
      </section>

      <footer className="relative border-t border-border/60 bg-background/60 px-6 py-8 text-center text-xs leading-relaxed text-muted-foreground">
        Los mensajes son de quienes los escriben. Podés reportar u ocultar
        contenido desde el enlace de administración de tu sala.
      </footer>
    </main>
  );
}
