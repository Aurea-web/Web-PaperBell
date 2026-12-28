import type { Metadata } from "next";
import { Suspense } from "react";
import { NyeBackdrop } from "@/components/NyeBackdrop";
import { RoomView } from "@/components/RoomView";
import {
  buildRoomShareDescription,
  fetchRoomOverview,
} from "@/lib/server/room-metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const overview = await fetchRoomOverview(slug);
  const title = overview
    ? `${overview.title} · Brindis 2027`
    : "Sala no encontrada · Brindis 2027";
  const description = buildRoomShareDescription(overview);
  const imageUrl = `/${slug}/opengraph-image`;

  return {
    title,
    description,
    openGraph: {
      type: "website",
      locale: "es",
      siteName: "Brindis 2027",
      title,
      description,
      images: [{ url: imageUrl, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

function RoomLoading() {
  return (
    <div className="relative z-10 mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.25em] text-amber-300/80">
        Abriendo la sala
      </p>
      <p className="mt-3 text-slate-300">Preparando la mesa de brindis...</p>
    </div>
  );
}

async function RoomContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <RoomView slug={slug} />;
}

export default function RoomPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="relative min-h-screen overflow-hidden">
      <NyeBackdrop />
      <Suspense fallback={<RoomLoading />}>
        <RoomContent params={params} />
      </Suspense>
    </main>
  );
}
