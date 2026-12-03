"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useStation } from "@/hooks/useStation";
import { STATIONS } from "@/lib/scenes";
import { range, rng } from "@/lib/math";
import { useExperience } from "@/lib/store";
import { pieceGeometry } from "../objects/geometries";
import { mats } from "../objects/materials";
import { SpiceSwirl, type SwirlDrive } from "../objects/Effects";

/**
 * Chapter XI — Customer Stories. A vast, slowly turning spice galaxy forms the
 * backdrop from which the (HTML) testimonial cards emerge, with candied mango
 * pieces drifting through it.
 */
export function Stories() {
  const quality = useExperience((s) => s.quality);
  const swirl = useRef<SwirlDrive>({ progress: 0, explode: 0.25, opacity: 0 });
  const galaxy = useRef<THREE.Group>(null);
  const ref = useStation(10, 10, (p) => {
    swirl.current.progress = p * 0.5;
    swirl.current.opacity = range(p, 0, 0.25) * (1 - range(p, 0.92, 1)) * 0.75;
  });
  const drift = useRef<THREE.InstancedMesh>(null);
  const data = useMemo(() => {
    const r = rng(55);
    return Array.from({ length: 40 }, () => ({ x: (r() - 0.5) * 18, y: (r() - 0.5) * 9, z: (r() - 0.5) * 8, s: r() * 6, v: 0.1 + r() * 0.3 }));
  }, []);
  const d = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    if (!ref.current?.visible) return;
    const t = clock.elapsedTime;
    if (galaxy.current) galaxy.current.rotation.set(0.5, t * 0.04, 0.15);
    if (drift.current) {
      data.forEach((m, i) => {
        d.position.set(m.x + Math.sin(t * m.v + m.s) * 0.8, m.y + Math.cos(t * m.v * 0.8 + m.s) * 0.6, m.z);
        d.rotation.set(t * m.v + m.s, t * m.v * 1.3, m.s);
        d.scale.setScalar(1.2);
        d.updateMatrix();
        drift.current!.setMatrixAt(i, d.matrix);
      });
      drift.current.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <group ref={ref} position={STATIONS.stories}>
      <group ref={galaxy} scale={2.4}>
        <SpiceSwirl count={quality === "high" ? 18000 : 6000} drive={swirl} size={0.9} />
      </group>
      <instancedMesh ref={drift} args={[pieceGeometry(), mats.piece(), data.length]} frustumCulled={false} />
    </group>
  );
}
