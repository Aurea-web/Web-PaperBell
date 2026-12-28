import { ImageResponse } from "next/og";
import { OgCard } from "@/components/OgCard";

export const alt = "Brindis 2027 — Cápsula de deseos de Año Nuevo";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <OgCard
      eyebrow="BRINDIS 2027"
      title="Un deseo sellado para recibir el 2027"
      subtitle="Creá tu sala y compartí tu enlace para brindar en la medianoche"
    />,
    size,
  );
}
