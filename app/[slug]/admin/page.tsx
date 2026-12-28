import type { Metadata } from "next";
import { Suspense } from "react";
import { NyeBackdrop } from "@/components/NyeBackdrop";
import { AdminView } from "@/components/AdminView";

export const metadata: Metadata = {
  title: "Administrar sala · Brindis 2027",
  robots: { index: false, follow: false },
};

function AdminLoading() {
  return (
    <div className="relative z-10 mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.25em] text-amber-300/80">
        Panel de administración
      </p>
      <p className="mt-3 text-slate-300">Abriendo tu sala...</p>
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
    <main className="relative min-h-screen overflow-hidden">
      <NyeBackdrop />
      <Suspense fallback={<AdminLoading />}>
        <AdminContent params={params} />
      </Suspense>
    </main>
  );
}
