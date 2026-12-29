"use client";

import { Environment, Stars } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useRef } from "react";
import { AmbientFireworks } from "./ambient-fireworks";
import { CitySkyline } from "./city-skyline";
import { Envelope } from "./envelope";
import { Fireworks2027 } from "./fireworks-2027";

type Props = {
  open: boolean;
  onToggle: () => void;
};

function Content({ open, onToggle }: Props) {
  const { viewport, camera } = useThree();
  const progress = useRef(0);
  const near = Math.min(1, viewport.width / 11);
  const far = viewport.getCurrentViewport(camera, [0, 1.3, -6]);
  const textScale = Math.min(1, (far.width * 0.85) / 10);

  return (
    <>
      <ambientLight intensity={0.35} color="#9fb0ff" />
      <directionalLight position={[3, 4, 6]} intensity={1.1} color="#ffe2b0" />
      <pointLight position={[0, 3, -3]} intensity={18} color="#f4c06a" distance={14} />

      <Stars radius={70} depth={40} count={5000} factor={3.2} saturation={0} fade speed={0.6} />
      <AmbientFireworks />
      <Fireworks2027 position={[0, 1.3, -6]} scale={textScale} />
      <CitySkyline />

      <group position={[0, -1.05, 0]} scale={near}>
        <Envelope open={open} onToggle={onToggle} progressRef={progress} />
      </group>

      <Suspense fallback={null}>
        <Environment preset="night" />
      </Suspense>
    </>
  );
}

export default function NightScene(props: Props) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0.5, 12], fov: 40 }}
      gl={{ antialias: true, alpha: true }}
      className="!absolute inset-0"
    >
      <Content {...props} />
    </Canvas>
  );
}
