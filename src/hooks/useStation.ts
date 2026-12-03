"use client";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { useExperience } from "@/lib/store";
import { sceneEnd, sceneStart } from "@/lib/scenes";

/**
 * Binds a station group to a range of chapters. The group is only visible
 * (and its per-frame logic only runs) while the camera is near those chapters,
 * which keeps the GPU/CPU budget focused on what's on screen. Materials stay
 * compiled, so toggling visibility never causes shader hitches.
 *
 * `tick` receives the station's own 0..1 progress across [first..last].
 */
export function useStation(
  first: number,
  last: number,
  tick?: (local: number, global: number, state: { time: number; delta: number }) => void,
  margin = 0.035,
) {
  const ref = useRef<THREE.Group>(null);
  const a = sceneStart(first);
  const b = sceneEnd(last);
  useFrame(({ clock }, delta) => {
    const p = useExperience.getState().progress;
    const active = p > a - margin && p < b + margin;
    if (ref.current) ref.current.visible = active;
    if (active && tick) tick(Math.min(1, Math.max(0, (p - a) / (b - a))), p, { time: clock.elapsedTime, delta });
  });
  return ref;
}
