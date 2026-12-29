"use client";

/* eslint-disable react-hooks/purity, react-hooks/immutability */
// La escena Three.js usa buffers imperativos y aleatoriedad de render estable.

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import {
  createSparkGeometry,
  createSparkMaterial,
  randomUnitVector,
} from "./spark-material";

const SLOTS = 6;
const PER_SLOT = 160;
const PALETTE: [number, number, number][] = [
  [1, 0.8, 0.4],
  [1, 0.93, 0.78],
  [0.7, 0.8, 1],
];

function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function AmbientFireworks() {
  const count = SLOTS * PER_SLOT;
  const geometry = useMemo(() => createSparkGeometry(count), [count]);
  const material = useMemo(() => createSparkMaterial(), []);
  const data = useMemo(() => {
    const dirs = new Float32Array(count * 3);
    const rand = new Float32Array(count);
    const v = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      randomUnitVector(v).multiplyScalar(0.75 + Math.random() * 0.25);
      dirs.set([v.x, v.y, v.z], i * 3);
      rand[i] = Math.random();
    }
    const periods = Array.from(
      { length: SLOTS },
      (_, s) => 4.2 + hash(s) * 2.5,
    );
    const offsets = Array.from(
      { length: SLOTS },
      (_, s) => hash(s + 10) * 6,
    );
    return { dirs, rand, periods, offsets };
  }, [count]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const pos = geometry.attributes.position.array as Float32Array;
    const size = geometry.attributes.aSize.array as Float32Array;
    const alpha = geometry.attributes.aAlpha.array as Float32Array;
    const color = geometry.attributes.aColor.array as Float32Array;

    for (let s = 0; s < SLOTS; s++) {
      const period = data.periods[s];
      const tt = t + data.offsets[s];
      const cycle = Math.floor(tt / period);
      const local = tt - cycle * period;
      const seed = s * 97 + cycle * 13;
      const side = hash(seed) > 0.5 ? 1 : -1;
      const cx = side * (7 + hash(seed + 1) * 9);
      const cy = 1 + hash(seed + 2) * 6;
      const cz = -12 - hash(seed + 3) * 6;
      const radius = 1.8 + hash(seed + 4) * 1.6;
      const c = PALETTE[Math.floor(hash(seed + 5) * PALETTE.length)];
      const rocket = 1.0;
      const life = 2.6;

      for (let k = 0; k < PER_SLOT; k++) {
        const i = s * PER_SLOT + k;
        const i3 = i * 3;
        if (local < rocket) {
          if (k > 10) {
            alpha[i] = 0;
            continue;
          }
          const p = Math.max(0, local / rocket - k * 0.02);
          const e = 1 - Math.pow(1 - p, 3);
          pos[i3] = cx;
          pos[i3 + 1] = -9 + (cy + 9) * e;
          pos[i3 + 2] = cz;
          alpha[i] = (1 - k / 10) * 0.8;
          size[i] = 1.6 - k * 0.1;
          color.set(c, i3);
          continue;
        }
        const p = local - rocket;
        if (p > life) {
          alpha[i] = 0;
          continue;
        }
        const spread = (1 - Math.exp(-p * 3.5)) * radius;
        pos[i3] = cx + data.dirs[i3] * spread;
        pos[i3 + 1] = cy + data.dirs[i3 + 1] * spread - 0.45 * p * p;
        pos[i3 + 2] = cz + data.dirs[i3 + 2] * spread;
        const fade = 1 - p / life;
        const bloom = Math.min(1, spread / (radius * 0.4));
        alpha[i] =
          bloom * fade * fade * (0.6 + 0.4 * Math.sin(t * 9 + data.rand[k] * 30));
        size[i] = 1.4 + data.rand[k] * 0.8;
        color.set(c, i3);
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.aSize.needsUpdate = true;
    geometry.attributes.aAlpha.needsUpdate = true;
    geometry.attributes.aColor.needsUpdate = true;
  });

  return <points geometry={geometry} material={material} />;
}
