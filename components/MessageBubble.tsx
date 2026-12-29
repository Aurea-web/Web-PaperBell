import type { Ref } from "react";
import { WISH_KIND_LABELS, type Wish } from "@/lib/nye";

function nameSizing(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const longest = Math.max(1, ...words.map((word) => word.length));
  const twoLines = words.length > 1 && name.length > 8;
  const perLine = twoLines ? longest : Math.max(name.length, 1);
  return {
    fontSize: `${Math.min(16, Math.max(9, 92 / Math.max(perLine, 4)))}cqi`,
    emojiSize: twoLines ? "32cqi" : "38cqi",
  };
}

export function MessageBubble({
  wish,
  onSelect,
  tabIndex,
  className,
  style,
  ref,
}: {
  wish: Wish;
  onSelect: () => void;
  tabIndex?: number;
  className?: string;
  style?: React.CSSProperties;
  ref?: Ref<HTMLButtonElement>;
}) {
  const author = wish.author_name?.trim() || "Anónimo";
  const meta = WISH_KIND_LABELS[wish.kind];
  const { fontSize, emojiSize } = nameSizing(author);

  return (
    <button
      ref={ref}
      type="button"
      tabIndex={tabIndex}
      style={style}
      onClick={onSelect}
      aria-label={`Leer deseo de ${author}: ${meta?.label ?? wish.kind}`}
      className={`message-bubble @container flex aspect-square shrink-0 cursor-pointer flex-col items-center justify-center gap-[3cqi] rounded-full text-center ${className ?? ""}`}
    >
      <span
        aria-hidden="true"
        className="font-emoji leading-none"
        style={{ fontSize: emojiSize }}
      >
        {meta?.icon ?? "✦"}
      </span>
      <span
        className="line-clamp-2 max-w-[78%] font-sans leading-[1.1] font-bold break-words text-balance text-foreground"
        style={{ fontSize }}
      >
        {author}
      </span>
    </button>
  );
}
