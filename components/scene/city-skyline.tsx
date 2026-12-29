"use client";

/* eslint-disable react-hooks/purity */
// Los edificios se generan una sola vez con aleatoriedad de render estable.

import { useMemo } from "react";
import * as THREE from "three";

function makeWindowTexture(seed: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, 64, 128);
  let s = seed;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  for (let y = 4; y < 128; y += 12) {
    for (let x = 4; x < 64; x += 14) {
      const r = rnd();
      if (r < 0.32) {
        const warm = rnd() > 0.25;
        ctx.fillStyle = warm
          ? `rgba(255, 205, 130, ${0.5 + rnd() * 0.5})`
          : `rgba(170, 195, 255, ${0.4 + rnd() * 0.4})`;
        ctx.fillRect(x, y, 8, 6);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

type Building = {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  tex: THREE.Texture;
  shade: string;
  spire: boolean;
};

const BASE_Y = -10;

export function CitySkyline() {
  const buildings = useMemo<Building[]>(() => {
    if (typeof document === "undefined") return [];
    const bases = [makeWindowTexture(7), makeWindowTexture(42), makeWindowTexture(133)];
    const list: Building[] = [];
    const rows = [
      { z: -20, count: 34, min: 2.5, max: 7, shade: "#0a0f26" },
      { z: -15, count: 28, min: 1.5, max: 5, shade: "#070b1d" },
    ];
    rows.forEach((row, ri) => {
      let x = -26;
      for (let i = 0; i < row.count && x < 26; i++) {
        const w = 1 + Math.random() * 1.6;
        const center = 1 - Math.min(1, Math.abs(x) / 26);
        const h = row.min + Math.random() * (row.max - row.min) * (0.5 + center * 0.7);
        const tex = bases[(i + ri) % bases.length].clone();
        tex.repeat.set(Math.max(1, Math.round(w)), Math.max(1, Math.round(h / 2)));
        tex.needsUpdate = true;
        list.push({
          x: x + w / 2,
          z: row.z + (Math.random() - 0.5) * 1.5,
          w,
          h,
          d: 1 + Math.random(),
          tex,
          shade: row.shade,
          spire: Math.random() > 0.85,
        });
        x += w + Math.random() * 0.25;
      }
    });
    return list;
  }, []);

  return (
    <group>
      {buildings.map((b, i) => (
        <group key={i} position={[b.x, BASE_Y + b.h / 2, b.z]}>
          <mesh>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial
              color={b.shade}
              roughness={0.9}
              emissive="#ffffff"
              emissiveMap={b.tex}
              emissiveIntensity={0.6}
            />
          </mesh>
          {b.spire && (
            <>
              <mesh position={[0, b.h / 2 + 0.6, 0]}>
                <cylinderGeometry args={[0.03, 0.05, 1.2, 6]} />
                <meshStandardMaterial color={b.shade} />
              </mesh>
              <mesh position={[0, b.h / 2 + 1.25, 0]}>
                <sphereGeometry args={[0.07, 8, 8]} />
                <meshBasicMaterial color="#ff7a6a" toneMapped={false} />
              </mesh>
            </>
          )}
        </group>
      ))}
    </group>
  );
}
