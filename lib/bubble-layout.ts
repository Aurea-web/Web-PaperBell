export function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type FloatParams = {
  duration: number;
  delay: number;
  dx: number;
  dy: number;
  rotate: number;
  scale: number;
};

export function floatParams(count: number, seed = 2027): FloatParams[] {
  const rand = seededRandom(seed);
  return Array.from({ length: count }, () => ({
    duration: 3.2 + rand() * 2.8,
    delay: -rand() * 6,
    dx: (rand() - 0.5) * 14,
    dy: -(6 + rand() * 10),
    rotate: (rand() - 0.5) * 8,
    scale: 0.9 + rand() * 0.12,
  }));
}
