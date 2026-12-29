"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { floatParams, seededRandom } from "@/lib/bubble-layout";
import type { Wish } from "@/lib/nye";
import { MessageBubble } from "./MessageBubble";

const VISIBLE = 5;
const BURST_MS = 420;

const NARROW_SLOTS = [
  { x: 24, y: 20 },
  { x: 75, y: 18 },
  { x: 50, y: 47 },
  { x: 23, y: 76 },
  { x: 77, y: 74 },
];
const WIDE_SLOTS = [
  { x: 13, y: 34 },
  { x: 33, y: 25 },
  { x: 68, y: 26 },
  { x: 87, y: 44 },
  { x: 17, y: 76 },
];
const floats = floatParams(VISIBLE);
const SPARKS = Array.from({ length: 10 }, (_, i) => i * 36);

type Slot = { wish: Wish; delay: number } | null;

function hashString(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function jitter(id: string) {
  const r = seededRandom(hashString(id) * 97 + 13);
  return { x: (r() - 0.5) * 7, y: (r() - 0.5) * 7 };
}

export function BubbleField({
  wishes,
  paused,
  onSelect,
}: {
  wishes: Wish[];
  paused: boolean;
  onSelect: (wish: Wish) => void;
}) {
  const [slots, setSlots] = useState<Slot[]>(() =>
    Array.from({ length: VISIBLE }, () => null),
  );
  const [bursting, setBursting] = useState<number | null>(null);
  const [opened, setOpened] = useState(0);
  const slotsRef = useRef<Slot[]>(slots);
  const wishesRef = useRef(wishes);
  const seenRef = useRef<Set<string>>(new Set());
  const burstTimerRef = useRef<number | null>(null);

  useEffect(() => {
    wishesRef.current = wishes;
  }, [wishes]);

  const fillSlots = useCallback((stagger: boolean) => {
    const current = slotsRef.current;
    const validIds = new Set(wishesRef.current.map((wish) => wish.id));
    const next = current.map((slot) =>
      slot && validIds.has(slot.wish.id) ? slot : null,
    );
    const used = new Set(
      next
        .filter((slot): slot is NonNullable<Slot> => slot !== null)
        .map((slot) => slot.wish.id),
    );
    let order = 0;
    const filled = next.map((slot) => {
      if (slot) return slot;
      const wish = wishesRef.current.find(
        (item) => !seenRef.current.has(item.id) && !used.has(item.id),
      );
      if (!wish) return null;
      seenRef.current.add(wish.id);
      used.add(wish.id);
      return { wish, delay: stagger ? 150 + order++ * 120 : 0 };
    });
    const changed = filled.some(
      (slot, index) => slot?.wish.id !== current[index]?.wish.id,
    );
    if (!changed) return;
    slotsRef.current = filled;
    setSlots(filled);
  }, []);

  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => fillSlots(true), 0);
    return () => window.clearTimeout(timer);
  }, [wishes, paused, fillSlots]);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current !== null) {
        window.clearTimeout(burstTimerRef.current);
      }
    };
  }, []);

  const burst = (slotIndex: number) => {
    if (paused || bursting !== null) return;
    const slot = slotsRef.current[slotIndex];
    if (!slot) return;
    setBursting(slotIndex);
    burstTimerRef.current = window.setTimeout(() => {
      burstTimerRef.current = null;
      const cleared = slotsRef.current.map((item, index) =>
        index === slotIndex ? null : item,
      );
      slotsRef.current = cleared;
      setSlots(cleared);
      setBursting(null);
      setOpened((count) => count + 1);
      onSelect(slot.wish);
    }, BURST_MS);
  };

  const done =
    wishes.length > 0 &&
    opened >= wishes.length &&
    slots.every((slot) => slot === null) &&
    bursting === null;
  const remaining = Math.max(0, wishes.length - opened);

  return (
    <div className="absolute inset-x-2 inset-y-1">
      <ul
        className="bubble-field absolute inset-0"
        aria-label="Deseos compartidos"
      >
        {slots.map((slot, index) => {
          if (!slot) return null;
          const wish = slot.wish;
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
          const isBursting = bursting === index;
          return (
            <li
              key={wish.id}
              className="floating-bubble pointer-events-auto"
              style={vars}
            >
              <div
                className="bubble-pop"
                style={{ animationDelay: `${slot.delay}ms` }}
              >
                <div className="bubble-float">
                  <div className={isBursting ? "bubble-burst" : undefined}>
                    <MessageBubble
                      wish={wish}
                      onSelect={() => burst(index)}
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
        className="pointer-events-none absolute inset-x-0 bottom-1 flex justify-center text-center text-xs font-medium text-muted-foreground md:text-sm"
      >
        <span className="rounded-full border border-border/70 bg-background/70 px-3 py-1 backdrop-blur-sm">
          {done
            ? "Leíste los deseos disponibles"
            : `${remaining} ${remaining === 1 ? "deseo" : "deseos"} por descubrir · toca una burbuja`}
        </span>
      </p>
    </div>
  );
}
