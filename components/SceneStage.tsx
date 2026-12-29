"use client";

import dynamic from "next/dynamic";
import {
  Component,
  type ReactNode,
  useSyncExternalStore,
} from "react";
import { SkyDecor } from "./SkyDecor";

const NightScene = dynamic(() => import("./scene/night-scene"), { ssr: false });

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function getReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getServerReducedMotion() {
  return true;
}

let cachedWebGLSupport: boolean | null = null;

function supportsWebGL() {
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const context =
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl");
    cachedWebGLSupport = Boolean(context);
  } catch {
    cachedWebGLSupport = false;
  }
  return cachedWebGLSupport;
}

function getServerWebGLSupport() {
  return false;
}

function subscribeNoop() {
  return () => {};
}

class SceneErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

export function useSceneFallback() {
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getServerReducedMotion,
  );
  const webgl = useSyncExternalStore(
    subscribeNoop,
    supportsWebGL,
    getServerWebGLSupport,
  );
  return reducedMotion || !webgl;
}

export function SceneStage({
  open,
  onToggle,
}: {
  open: boolean;
  onToggle: () => void;
}) {
  const fallback = useSceneFallback();

  if (fallback) {
    return <SkyDecor />;
  }

  return (
    <div className="absolute inset-0 overflow-hidden">
      <SceneErrorBoundary fallback={<SkyDecor />}>
        <NightScene open={open} onToggle={onToggle} />
      </SceneErrorBoundary>
    </div>
  );
}
