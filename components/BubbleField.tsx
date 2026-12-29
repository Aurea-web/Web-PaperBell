"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { floatParams, seededRandom } from "@/lib/bubble-layout";
import { BUBBLES_PER_CARD, groupWishesIntoCards } from "@/lib/wish-cards";
import type { Wish } from "@/lib/nye";
import { MessageBubble } from "./MessageBubble";

const BURST_MS = 420;

// Cuatro posiciones bien repartidas en la pantalla, lejos del sobre central.
const NARROW_SLOTS = [
  { x: 24, y: 22 },
  { x: 76, y: 21 },
  { x: 24, y: 75 },
  { x: 76, y: 74 },
];
const WIDE_SLOTS = [
  { x: 13, y: 34 },
  { x: 87, y: 35 },
  { x: 20, y: 74 },
  { x: 80, y: 73 },
];
const floats = floatParams(BUBBLES_PER_CARD);
const SPARKS = Array.from({ length: 10 }, (_, i) => i * 36);

function hashString(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function jitter(id: string) {
  const r = seededRandom(hashString(id) * 97 + 13);
  return { x: (r() - 0.5) * 6, y: (r() - 0.5) * 6 };
}

export function BubbleField({
  wishes,
  totalCount,
  paused,
  hasMore,
  loadingMore,
  onNeedMore,
  onSelect,
}: {
  wishes: Wish[];
  totalCount: number;
  paused: boolean;
  hasMore: boolean;
  loadingMore: boolean;
  onNeedMore: () => void;
  onSelect: (wish: Wish) => void;
}) {
  const cards = useMemo(() => groupWishesIntoCards(wishes), [wishes]);
  const [cardIndex, setCardIndex] = useState(0);
  const [openedIds, setOpenedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [burstingId, setBurstingId] = useState<string | null>(null);
  const openedIdsRef = useRef(openedIds);
  const burstTimerRef = useRef<number | null>(null);

  useEffect(() => {
    openedIdsRef.current = openedIds;
  }, [openedIds]);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current !== null) {
        window.clearTimeout(burstTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (cards.length === 0) {
      if (cardIndex === 0) return;
      const timer = window.setTimeout(() => setCardIndex(0), 0);
      return () => window.clearTimeout(timer);
    }
    if (cardIndex <= cards.length - 1) return;
    const timer = window.setTimeout(
      () => setCardIndex(cards.length - 1),
      0,
    );
    return () => window.clearTimeout(timer);
  }, [cards.length, cardIndex]);

  const safeCardIndex = cards.length === 0 ? 0 : Math.min(cardIndex, cards.length - 1);
  const currentCard = cards[safeCardIndex] ?? [];
  const currentCardCompleted =
    currentCard.length > 0 &&
    currentCard.every((wish) => openedIds.has(wish.id));

  // Al terminar una carta (y cerrar el diálogo si estaba abierto) pasa a la
  // siguiente con 4 deseos distintos, sin repetir burbujas ya abiertas.
  useEffect(() => {
    if (paused || burstingId !== null) return;
    if (!currentCardCompleted) return;
    if (safeCardIndex >= cards.length - 1) return;
    const timer = window.setTimeout(
      () => setCardIndex(safeCardIndex + 1),
      0,
    );
    return () => window.clearTimeout(timer);
  }, [
    paused,
    burstingId,
    currentCardCompleted,
    safeCardIndex,
    cards.length,
  ]);

  // Si estamos en la última carta cargada y quedan páginas, trae la siguiente
  // para poder seguir avanzando sin botón manual.
  useEffect(() => {
    if (!hasMore || loadingMore || cards.length === 0) return;
    if (safeCardIndex >= cards.length - 1) onNeedMore();
  }, [hasMore, loadingMore, cards.length, safeCardIndex, onNeedMore]);

  const openedCount = wishes.reduce(
    (count, wish) => count + (openedIds.has(wish.id) ? 1 : 0),
    0,
  );
  const total = Math.max(totalCount, wishes.length);
  const remaining = Math.max(0, total - openedCount);
  const totalCards = Math.max(cards.length, Math.ceil(total / BUBBLES_PER_CARD));
  const done =
    wishes.length > 0 &&
    !hasMore &&
    currentCardCompleted &&
    safeCardIndex >= cards.length - 1 &&
    remaining === 0;

  const burst = (wish: Wish) => {
    if (paused || burstingId !== null) return;
    setBurstingId(wish.id);
    burstTimerRef.current = window.setTimeout(() => {
      burstTimerRef.current = null;
      const nextOpened = new Set(openedIdsRef.current);
      nextOpened.add(wish.id);
      openedIdsRef.current = nextOpened;
      setOpenedIds(nextOpened);
      setBurstingId(null);
      onSelect(wish);
    }, BURST_MS);
  };

  return (
    <div className="absolute inset-x-2 inset-y-1">
      <ul
        className="bubble-field absolute inset-0"
        aria-label="Deseos compartidos"
      >
        {currentCard.map((wish, index) => {
          if (openedIds.has(wish.id)) return null;
          const float = floats[index];
          const offset = jitter(wish.id);
          const vars = {
            "--xn": `${NARROW_SLOTS[index].x + offset.x}%`,
            "--yn": `${NARROW_SLOTS[index].y + offset.y * 0.6}%`,
            "--xw": `${WIDE_SLOTS[index].x + offset.x * 0.6}%`,
            "--yw": `${WIDE_SLOTS[index].y + offset.y}%`,
            "--s": float.scale,
            "--dur": `${float.duration}s`,
            "--delay": `${float.delay}s`,
            "--fx": `${float.dx}px`,
            "--fy": `${float.dy}px`,
            "--fr": `${float.rotate}deg`,
          } as React.CSSProperties;
          const isBursting = burstingId === wish.id;
          return (
            <li
              key={wish.id}
              className="floating-bubble pointer-events-auto"
              style={vars}
            >
              <div
                className="bubble-pop"
                style={{ animationDelay: `${140 + index * 110}ms` }}
              >
                <div className="bubble-float">
                  <div className={isBursting ? "bubble-burst" : undefined}>
                    <MessageBubble
                      wish={wish}
                      onSelect={() => burst(wish)}
                      className="w-full"
                    />
                  </div>
                  {isBursting && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                    >
                      {SPARKS.map((angle) => (
                        <span
                          key={angle}
                          className="bubble-spark"
                          style={{ "--a": `${angle}deg` } as React.CSSProperties}
                        />
                      ))}
                    </span>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <p
        aria-live="polite"
        className="pointer-events-none absolute inset-x-0 bottom-1 flex justify-center px-2 text-center text-xs font-medium text-muted-foreground md:text-sm"
      >
        <span className="rounded-full border border-border/70 bg-background/70 px-3 py-1 backdrop-blur-sm">
          {done ? (
            total === 1
              ? "Leíste el mensaje de tu carta"
              : `Leíste los ${total} mensajes de tu carta`
          ) : (
            <>
              Carta {safeCardIndex + 1} de {Math.max(1, totalCards)} ·{" "}
              {remaining} {remaining === 1 ? "deseo" : "deseos"} por descubrir
              <span className="hidden sm:inline"> · toca una burbuja</span>
            </>
          )}
        </span>
      </p>
    </div>
  );
}
