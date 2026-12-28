import { ImageResponse } from "next/og";
import { OgCard } from "@/components/OgCard";
import {
  fetchRoomOverview,
  formatUnlockLabel,
  wishCountLabel,
} from "@/lib/server/room-metadata";

export const alt = "Brindis 2027";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function truncate(text: string, maxLength: number): string {
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const overview = await fetchRoomOverview(slug);

  const title = truncate(overview?.title ?? "Brindis 2027", 70);
  const subtitle = overview
    ? overview.is_unlocked
      ? overview.wish_count === 0
        ? "Todavía no hay deseos. Sé la primera persona en brindar"
        : `${wishCountLabel(overview.wish_count)} ya compartidos`
      : `${wishCountLabel(overview.wish_count)} sellados · se abre el ${formatUnlockLabel(overview)}`
    : "Cápsula de deseos de Año Nuevo";

  return new ImageResponse(
    <OgCard eyebrow="BRINDIS 2027" title={title} subtitle={subtitle} />,
    size,
  );
}
