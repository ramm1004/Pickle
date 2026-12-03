"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, MeshReflectorMaterial, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { useStation } from "@/hooks/useStation";
import { STATIONS } from "@/lib/scenes";
import { range } from "@/lib/math";
import { useCart, useExperience } from "@/lib/store";
import { PRODUCTS } from "@/lib/products";
import { Jar } from "../objects/Jar";
import { mangoGeometry } from "../objects/geometries";
import { mats } from "../objects/materials";
import { GodRay } from "../objects/Effects";
import { Pollen } from "../objects/Atmosphere";

const JAR_BASE_Y = 1.62;
const HOTSPOTS: { pos: [number, number, number]; title: string; text: string }[] = [
  { pos: [0.55, 2.3, 0.35], title: "Hand-cut Rajapuri", text: "Raw mangoes cut with the seed-shell for crunch" },
  { pos: [-0.6, 2.6, 0.2], title: "Kachi-ghani oil", text: "Wood-pressed mustard oil seals every piece" },
  { pos: [0, 3.25, 0.3], title: "Cloth-tied seal", text: "Breathable mul-mul cloth, tied by hand" },
  { pos: [-0.3, 1.9, 0.6], title: "Zero preservatives", text: "Cured 21 days under the sun — nothing else" },
];

/**
 * Chapters IX & X — Product Showcase & Shop. The hero jar on a rotating
 * marble & gold pedestal with god rays, a mirror-like reflective floor and
 * cinematic spotlight shadows. In inspect mode the user can orbit and zoom
 * freely and discover hotspots. The cloth cap recolours to the product
 * currently selected in the shop.
 */
export function Showcase() {
  const quality = useExperience((s) => s.quality);
  const inspect = useExperience((s) => s.inspect);
  const selected = useExperience((s) => s.selectedProduct);
  const accent = PRODUCTS.find((p) => p.id === selected)?.accent ?? "#ffffff";
  const rays = useRef(0);
  const ref = useStation(8, 10, (p) => (rays.current = range(p, 0.02, 0.25)));
  const turntable = useRef<THREE.Group>(null);
  const hop = useRef(0);
  const pulse = useCart((s) => s.pulse);
  useEffect(() => {
    if (pulse) hop.current = 1;
  }, [pulse]);

  useFrame((_, dt) => {
    if (!ref.current?.visible || !turntable.current) return;
    if (!useExperience.getState().inspect) turntable.current.rotation.y += dt * 0.25;
    // Celebratory hop + spin when something is added to the cart
    hop.current = Math.max(0, hop.current - dt * 1.6);
    const h = Math.sin(hop.current * Math.PI);
    turntable.current.position.y = h * 0.25;
    turntable.current.rotation.y += h * dt * 6;
  });

  const decor = useMemo(
    () => [
      { p: [1.9, 0.14, 1.1], r: [Math.PI / 2, 0, 0.6] },
      { p: [2.3, 0.14, 0.6], r: [Math.PI / 2, 0, 2.2] },
      { p: [-2.1, 0.14, 1.0], r: [Math.PI / 2, 0, -0.4] },
      { p: [-1.7, 0.14, 1.6], r: [Math.PI / 2, 0, 1.4] },
    ] as { p: [number, number, number]; r: [number, number, number] }[],
    [],
  );

  return (
    <group ref={ref} position={STATIONS.showcase}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.002} receiveShadow>
        <planeGeometry args={[60, 60]} />
        {quality === "high" ? (
          <MeshReflectorMaterial
            blur={[300, 80]}
            resolution={1024}
            mixBlur={1}
            mixStrength={2.2}
            roughness={0.85}
            depthScale={1.1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#120c08"
            metalness={0.6}
            mirror={0.6}
          />
        ) : (
          <meshStandardMaterial color="#120c08" roughness={0.25} metalness={0.5} />
        )}
      </mesh>
      {/* Pedestal */}
      <mesh material={mats.marble()} position-y={0.14} castShadow receiveShadow>
        <cylinderGeometry args={[1.25, 1.35, 0.28, 64]} />
      </mesh>
      <mesh material={mats.gold()} position-y={0.3}>
        <cylinderGeometry args={[1.12, 1.18, 0.05, 64]} />
      </mesh>
      <mesh material={mats.marble()} position-y={0.92} castShadow receiveShadow>
        <cylinderGeometry args={[0.85, 0.95, 1.2, 64]} />
      </mesh>
      <mesh material={mats.gold()} position-y={1.55} castShadow>
        <cylinderGeometry args={[1.02, 0.98, 0.14, 64]} />
      </mesh>
      <group ref={turntable}>
        <group position-y={JAR_BASE_Y} scale={1.05}>
          <Jar cap capColor={accent} />
        </group>
      </group>
      {decor.map((m, i) => (
        <mesh key={i} geometry={mangoGeometry(32)} material={mats.mango()} position={m.p} rotation={m.r} scale={0.42} castShadow />
      ))}
      {[[-1.5, 0.02, 1.6, 0.5], [1.4, 0.02, 1.7, -0.7]].map(([x, y, z, r], i) => (
        <mesh key={i} material={mats.leaf()} position={[x, y, z]} rotation={[-Math.PI / 2, 0, r]} scale={[0.35, 0.9, 1]}>
          <circleGeometry args={[0.5, 24]} />
        </mesh>
      ))}
      <GodRay position={[0, 6.2, 0]} height={9} radius={2.4} opacity={0.22} color="#ffd38a" drive={rays} />
      <GodRay position={[-2.6, 6.5, -1.5]} rotation={[0, 0, -0.35]} height={10} radius={1.2} opacity={0.12} color="#ffb347" drive={rays} />
      <GodRay position={[2.8, 6.5, -1.8]} rotation={[0, 0, 0.35]} height={10} radius={1.2} opacity={0.12} color="#ffb347" drive={rays} />
      <group position={[0, 2.5, 0]}>
        <Pollen count={quality === "high" ? 600 : 200} area={[8, 5, 6]} color="#ffd9a0" />
      </group>

      {inspect && (
        <>
          <OrbitControls
            makeDefault
            target={[STATIONS.showcase[0], 2.3, STATIONS.showcase[2]]}
            minDistance={2.2}
            maxDistance={9}
            minPolarAngle={0.3}
            maxPolarAngle={Math.PI / 2 - 0.05}
            enablePan={false}
            enableDamping
          />
          {HOTSPOTS.map((h) => (
            <Html key={h.title} position={h.pos} center distanceFactor={6} zIndexRange={[40, 0]}>
              <div className="hotspot group">
                <span className="hotspot-dot" />
                <div className="hotspot-card">
                  <strong>{h.title}</strong>
                  <span>{h.text}</span>
                </div>
              </div>
            </Html>
          ))}
        </>
      )}
    </group>
  );
}
