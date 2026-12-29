import type { Wish } from "@/lib/nye";

// Cada carta agrupa hasta 4 burbujas. El feed llega de más reciente a más
// antiguo, así que las cartas conservan ese orden y las páginas viejas se
// agregan al final sin rearmar las cartas ya mostradas.
export const BUBBLES_PER_CARD = 4;

export function groupWishesIntoCards(
  wishes: Wish[],
  size = BUBBLES_PER_CARD,
): Wish[][] {
  const cards: Wish[][] = [];
  for (let index = 0; index < wishes.length; index += size) {
    cards.push(wishes.slice(index, index + size));
  }
  return cards;
}
