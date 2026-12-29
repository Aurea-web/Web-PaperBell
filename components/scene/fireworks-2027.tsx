"use client";

/* eslint-disable react-hooks/immutability */
// Los buffers de partículas se actualizan de forma imperativa en cada frame.

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import {
  createSparkGeometry,
  createSparkMaterial,
  randomUnitVector,
  smoothstep,
} from "./spark-material";

const DIGITS = ["2", "0", "2", "7"];
const TEXT_WIDTH = 10;
const CYCLE = 12;
const ROCKET_TIME = 1.3;
const ROCKET_START_Y = -8;
const TRAIL = 16;

type Layout = {
  count: number;
  targets: Float32Array;
  dirs: Float32Array;
  digit: Uint8Array;
  rank: Uint16Array;
  rand: Float32Array;
  centers: number[];
};

function sampleDigits(): Layout {
  const canvas = document.createElement("canvas");
  const H = 220;
  canvas.width = 900;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.font = '700 200px Georgia, "Times New Roman", serif';
  ctx.textBaseline = "middle";
  const widths = DIGITS.map((d) => ctx.measureText(d).width);
  const gap = 18;
  const total = widths.reduce((a, b) => a + b, 0) + gap * (DIGITS.length - 1);
  const scale = TEXT_WIDTH / total;
  const step = 5;

  const pts: { x: number; y: number; d: number }[] = [];
  const centers: number[] = [];
  let cursor = 0;
  DIGITS.forEach((d, i) => {
    ctx.clearRect(0, 0, canvas.width, H);
    ctx.fillStyle = "#fff";
    ctx.fillText(d, 20, H / 2 + 10);
    const data = ctx.getImageData(0, 0, canvas.width, H).data;
    for (let y = 0; y < H; y += step) {
      for (let x = 0; x < 20 + widths[i] + 4; x += step) {
        if (data[(y * canvas.width + x) * 4 + 3] > 140) {
          pts.push({
            x: (cursor + (x - 20) - total / 2) * scale,
            y: -(y - H / 2) * scale,
            d: i,
          });
        }
      }
    }
    centers.push((cursor + widths[i] / 2 - total / 2) * scale);
    cursor += widths[i] + gap;
  });

  const count = pts.length;
  const targets = new Float32Array(count * 3);
  const dirs = new Float32Array(count * 3);
  const digit = new Uint8Array(count);
  const rank = new Uint16Array(count);
  const rand = new Float32Array(count);
  const perDigit = [0, 0, 0, 0];
  const v = new THREE.Vector3();
  pts.forEach((p, i) => {
    targets[i * 3] = p.x + (Math.random() - 0.5) * 0.04;
    targets[i * 3 + 1] = p.y + (Math.random() - 0.5) * 0.04;
    targets[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
    randomUnitVector(v).multiplyScalar(1.6 + Math.random() * 1.6);
    dirs[i * 3] = v.x;
    dirs[i * 3 + 1] = v.y;
    dirs[i * 3 + 2] = v.z;
    digit[i] = p.d;
    rank[i] = perDigit[p.d]++;
    rand[i] = Math.random();
  });
  // Mezcla los rangos dentro de cada dígito para repartir la estela del cohete.
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    if (digit[i] === digit[j]) {
      const r = rank[i];
      rank[i] = rank[j];
      rank[j] = r;
    }
  }
  return { count, targets, dirs, digit, rank, rand, centers };
}

export function Fireworks2027(props: {
  position: [number, number, number];
  scale: number;
}) {
  const layout = useMemo(
    () => (typeof document === "undefined" ? null : sampleDigits()),
    [],
  );
  const geometry = useMemo(() => createSparkGeometry(layout?.count ?? 1), [layout]);
  const material = useMemo(() => createSparkMaterial(), []);

  useFrame(({ clock }) => {
    if (!layout) return;
    const t = clock.elapsedTime;
    const local = t % CYCLE;
    const pos = geometry.attributes.position.array as Float32Array;
    const size = geometry.attributes.aSize.array as Float32Array;
    const alpha = geometry.attributes.aAlpha.array as Float32Array;
    const color = geometry.attributes.aColor.array as Float32Array;
    const fadeStart = CYCLE - 2.4;
    const fade = local > fadeStart ? (local - fadeStart) / 2.4 : 0;

    for (let i = 0; i < layout.count; i++) {
      const d = layout.digit[i];
      const launch = 0.4 + d * 0.5;
      const burst = launch + ROCKET_TIME;
      const cx = layout.centers[d];
      const i3 = i * 3;

      if (local < launch) {
        alpha[i] = 0;
        continue;
      }

      if (local < burst) {
        const r = layout.rank[i];
        if (r >= TRAIL) {
          alpha[i] = 0;
          continue;
        }
        const p = Math.max(0, (local - launch) / ROCKET_TIME - r * 0.018);
        const e = 1 - Math.pow(1 - p, 3);
        pos[i3] = cx + Math.sin(p * 12 + d) * 0.04;
        pos[i3 + 1] = ROCKET_START_Y + (0 - ROCKET_START_Y) * e;
        pos[i3 + 2] = 0;
        alpha[i] = (1 - r / TRAIL) * 0.95;
        size[i] = r === 0 ? 2.4 : 1.4 - r * 0.05;
        color[i3] = 1;
        color[i3 + 1] = 0.85;
        color[i3 + 2] = 0.55;
        continue;
      }

      const p = local - burst;
      const spread = 1 - Math.exp(-p * 4);
      const ex = cx + layout.dirs[i3] * spread;
      const ey = layout.dirs[i3 + 1] * spread - 0.25 * p * p;
      const ez = layout.dirs[i3 + 2] * spread;
      const w = smoothstep(0.35, 1.9, p);
      const fall = fade * fade * 2.2;

      pos[i3] = ex + (layout.targets[i3] - ex) * w;
      pos[i3 + 1] = ey + (layout.targets[i3 + 1] - ey) * w - fall;
      pos[i3 + 2] = ez + (layout.targets[i3 + 2] - ez) * w;

      const flash = 1 - smoothstep(0, 0.5, p);
      const twinkle = 0.6 + 0.4 * Math.sin(t * 7 + layout.rand[i] * 40);
      const bloom = Math.min(1, spread * 2.5);
      alpha[i] = bloom * Math.min(1, twinkle + flash * 0.5) * (1 - fade);
      size[i] = 0.9 + layout.rand[i] * 0.6 + flash * 1.2;

      const g = w;
      color[i3] = 1;
      color[i3 + 1] = 0.95 - g * 0.2;
      color[i3 + 2] = 0.85 - g * 0.5;
    }

    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.aSize.needsUpdate = true;
    geometry.attributes.aAlpha.needsUpdate = true;
    geometry.attributes.aColor.needsUpdate = true;
  });

  if (!layout) return null;
  return (
    <points
      geometry={geometry}
      material={material}
      position={props.position}
      scale={props.scale}
    />
  );
}
