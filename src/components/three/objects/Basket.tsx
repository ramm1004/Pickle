"use client";
import { forwardRef, useMemo } from "react";
import * as THREE from "three";
import { mats } from "./materials";
import { mangoGeometry } from "./geometries";

/** Hand-woven bamboo basket (lathe) optionally pre-filled with mangoes. */
export const Basket = forwardRef<THREE.Group, { filled?: number; scale?: number }>(function Basket(
  { filled = 0, scale = 1 },
  ref,
) {
  const geo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.3, 0),
      new THREE.Vector2(0.36, 0.08),
      new THREE.Vector2(0.44, 0.3),
      new THREE.Vector2(0.48, 0.34),
    ];
    return new THREE.LatheGeometry(pts, 28);
  }, []);
  const mangoes = useMemo(() => {
    const out: [number, number, number, number][] = [];
    for (let i = 0; i < filled; i++) {
      const a = i * 2.4;
      const r = i === 0 ? 0 : 0.2 + (i % 2) * 0.06;
      out.push([Math.cos(a) * r, 0.28 + Math.floor(i / 6) * 0.1, Math.sin(a) * r, a]);
    }
    return out;
  }, [filled]);
  return (
    <group ref={ref} scale={scale}>
      <mesh geometry={geo} material={mats.weave()} castShadow receiveShadow />
      <mesh material={mats.weave()} position-y={0.34} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.48, 0.025, 6, 28]} />
      </mesh>
      {mangoes.map(([x, y, z, a], i) => (
        <mesh key={i} geometry={mangoGeometry(20)} material={mats.mango()} position={[x, y, z]} rotation={[1.2, a, 0.4]} scale={0.28} castShadow />
      ))}
    </group>
  );
});
