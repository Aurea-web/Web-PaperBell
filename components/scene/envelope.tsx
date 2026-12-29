"use client";

import { useCursor } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { smoothstep } from "./spark-material";

const W = 3;
const H = 2;
const FLAP_DEPTH = H * 0.62;

function makeLetterTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 340;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fbf7ee";
  ctx.fillRect(0, 0, 512, 340);
  ctx.fillStyle = "#b08a3e";
  ctx.font = "italic 46px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("Para ti, en 2027", 256, 78);
  ctx.strokeStyle = "rgba(30, 36, 70, 0.18)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const y = 130 + i * 30;
    ctx.beginPath();
    ctx.moveTo(70, y);
    ctx.lineTo(i === 5 ? 300 : 442, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function Envelope({
  open,
  onToggle,
  progressRef,
}: {
  open: boolean;
  onToggle: () => void;
  progressRef: { current: number };
}) {
  const root = useRef<THREE.Group>(null);
  const flap = useRef<THREE.Group>(null);
  const letter = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  useCursor(hovered);

  const { pocketShape, flapShape, letterTex } = useMemo(() => {
    const pocket = new THREE.Shape();
    pocket.moveTo(-W / 2, -H / 2);
    pocket.lineTo(W / 2, -H / 2);
    pocket.lineTo(W / 2, H / 2);
    pocket.lineTo(0, -0.05);
    pocket.lineTo(-W / 2, H / 2);
    pocket.closePath();
    const f = new THREE.Shape();
    f.moveTo(-W / 2, 0);
    f.lineTo(W / 2, 0);
    f.lineTo(0, -FLAP_DEPTH);
    f.closePath();
    return {
      pocketShape: pocket,
      flapShape: f,
      letterTex: typeof document === "undefined" ? null : makeLetterTexture(),
    };
  }, []);

  useFrame((state, dt) => {
    progressRef.current = THREE.MathUtils.damp(
      progressRef.current,
      open ? 1 : 0,
      open ? 1.6 : 3,
      dt,
    );
    const p = progressRef.current;
    if (flap.current) flap.current.rotation.x = -Math.PI * 1.06 * smoothstep(0, 0.45, p);
    if (letter.current) letter.current.position.y = 1.05 * smoothstep(0.35, 0.85, p);
    if (root.current) {
      const target = hovered && !open ? 1.05 : 1;
      const s = THREE.MathUtils.damp(root.current.scale.x, target, 6, dt);
      root.current.scale.setScalar(s);
      root.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.12 * (1 - p);
      root.current.position.y = Math.sin(state.clock.elapsedTime * 1.1) * 0.06;
    }
  });

  return (
    <group
      ref={root}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <mesh position={[0, 0, -0.04]}>
        <boxGeometry args={[W, H, 0.04]} />
        <meshStandardMaterial color="#d9cbaa" roughness={0.85} />
      </mesh>

      <mesh ref={letter} position={[0, 0, 0]}>
        <planeGeometry args={[W - 0.3, H - 0.25]} />
        <meshStandardMaterial map={letterTex} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>

      <mesh position={[0, 0, 0.03]}>
        <shapeGeometry args={[pocketShape]} />
        <meshStandardMaterial color="#efe4ca" roughness={0.85} side={THREE.DoubleSide} />
      </mesh>

      <group ref={flap} position={[0, H / 2, 0.05]}>
        <mesh>
          <shapeGeometry args={[flapShape]} />
          <meshStandardMaterial color="#e7d9b8" roughness={0.85} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -FLAP_DEPTH + 0.18, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.2, 0.22, 0.05, 40]} />
          <meshStandardMaterial color="#d6a64a" metalness={0.85} roughness={0.28} />
        </mesh>
        <mesh position={[0, -FLAP_DEPTH + 0.18, 0.06]}>
          <torusGeometry args={[0.12, 0.018, 12, 40]} />
          <meshStandardMaterial color="#f3cf7a" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
}
