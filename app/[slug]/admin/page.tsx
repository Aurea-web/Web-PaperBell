import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminView } from "@/components/AdminView";
import { SkyDecor } from "@/components/SkyDecor";

export const metadata: Metadata = {
  title: "Administrar sala · Brindis 2027",
  robots: { index: false, follow: false },
};

function AdminLoading() {
  return (
    <div className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <p className="text-xs font-medium tracking-[0.28em] text-primary/90 uppercase">
        Panel de administración
      </p>
      <p className="mt-3 text-sm text-muted-foreground">Abriendo tu sala...</p>
    </div>
  );
}

async function AdminContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <AdminView slug={slug} />;
}

export default function AdminPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="night-sky relative min-h-screen overflow-hidden">
      <SkyDecor />
      <Suspense fallback={<AdminLoading />}>
        <AdminContent params={params} />
      </Suspense>
    </main>
  );
}
