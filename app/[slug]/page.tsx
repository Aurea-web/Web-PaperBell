import type { Metadata } from "next";
import { Suspense } from "react";
import { RoomView } from "@/components/RoomView";
import { SkyDecor } from "@/components/SkyDecor";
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
    <div className="night-sky relative flex min-h-dvh flex-col overflow-hidden">
      <SkyDecor />
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
        <p className="font-serif text-4xl italic text-foreground">Brindis 2027</p>
        <p className="mt-4 text-xs font-medium tracking-[0.28em] text-primary/90 uppercase">
          Abriendo la sala
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Preparando la mesa de brindis...
        </p>
      </div>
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
      <Suspense fallback={<RoomLoading />}>
        <RoomContent params={params} />
      </Suspense>
    </main>
  );
}
