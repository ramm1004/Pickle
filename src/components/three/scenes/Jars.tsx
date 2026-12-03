"use client";
import { createRef, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useStation } from "@/hooks/useStation";
import { STATIONS } from "@/lib/scenes";
import { easeOutBack, lerp, range } from "@/lib/math";
import { Jar, type JarState } from "../objects/Jar";
import { mats } from "../objects/materials";
import { Stream, type StreamDrive } from "../objects/Effects";

const JARS = 5;
const SPACING = 1.6;
const TABLE_Y = 0.9;
const X = (i: number) => (i - (JARS - 1) / 2) * SPACING;
const timing = (i: number) => {
  const fill: [number, number] = [0.08 + i * 0.12, 0.2 + i * 0.12];
  const lid: [number, number] = [fill[1] + 0.02, fill[1] + 0.1];
  const label: [number, number] = [lid[1], lid[1] + 0.14];
  return { fill, lid, label };
};

/**
 * Chapter VIII — Jar Filling. Five glass jars rotate elegantly on a polished
 * table; a brass hopper glides above, filling each in turn. Gold lids spin
 * down and the block-printed labels wrap themselves around the glass.
 */
export function Jars() {
  const local = useRef(0);
  const states = useMemo(() => Array.from({ length: JARS }, () => createRef<JarState>() as RefObject<JarState>), []);
  useMemo(() => states.forEach((s) => (s.current = { fill: 0, label: 0, lid: 0 })), [states]);
  const flow = useRef<StreamDrive>({ flow: 0, opacity: 0.95 });
  const hopper = useRef<THREE.Group>(null);
  const jarGroups = useRef<(THREE.Group | null)[]>([]);

  const ref = useStation(7, 7, (p) => {
    local.current = p;
    let active = -1;
    states.forEach((s, i) => {
      const w = timing(i);
      s.current!.fill = range(p, ...w.fill);
      s.current!.lid = easeOutBack(range(p, ...w.lid));
      s.current!.label = range(p, ...w.label);
      if (p >= w.fill[0] - 0.03 && p <= w.fill[1]) active = i;
    });
    flow.current.flow = active >= 0 && p >= timing(active).fill[0] ? 1 : 0;
    flow.current.opacity = flow.current.flow;
    if (hopper.current) {
      const target = active >= 0 ? X(active) : p < 0.1 ? X(0) : X(JARS - 1) + 2.5;
      hopper.current.position.x = lerp(hopper.current.position.x, target, 0.12);
    }
  });

  useFrame(({ clock }) => {
    if (!ref.current?.visible) return;
    jarGroups.current.forEach((g, i) => {
      if (g) g.rotation.y = clock.elapsedTime * 0.35 + i * 1.3 + local.current * 2;
    });
  });

  return (
    <group ref={ref} position={STATIONS.jars}>
      <mesh material={mats.darkWood()} position-y={TABLE_Y - 0.06} receiveShadow castShadow>
        <boxGeometry args={[9.5, 0.12, 2]} />
      </mesh>
      {[-4.4, 4.4].map((x) => (
        <mesh key={x} material={mats.darkWood()} position={[x, (TABLE_Y - 0.12) / 2, 0]}>
          <boxGeometry args={[0.2, TABLE_Y - 0.12, 1.6]} />
        </mesh>
      ))}
      {states.map((s, i) => (
        <group key={i} position={[X(i), TABLE_Y, 0]} ref={(g) => void (jarGroups.current[i] = g)}>
          {/* Brass turntable disc under each jar */}
          <mesh material={mats.brass()} position-y={0.01}>
            <cylinderGeometry args={[0.7, 0.72, 0.03, 40]} />
          </mesh>
          <group position-y={0.03}>
            <Jar state={s} />
          </group>
        </group>
      ))}
      {/* Gliding brass hopper + pickle stream */}
      <group ref={hopper} position={[X(0), 0, 0]}>
        <mesh material={mats.brass()} position-y={3.4} castShadow>
          <cylinderGeometry args={[0.45, 0.12, 0.6, 32, 1, true]} />
        </mesh>
        <mesh material={mats.darkSteel()} position-y={3.95}>
          <cylinderGeometry args={[0.04, 0.04, 0.6, 8]} />
        </mesh>
        <Stream position={[0, 2.35, 0]} length={1.5} radius={[0.09, 0.11]} color="#a8300c" highlight="#ff9a3c" speed={2} drive={flow} />
      </group>
    </group>
  );
}
