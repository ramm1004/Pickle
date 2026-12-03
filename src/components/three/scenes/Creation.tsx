"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useStation } from "@/hooks/useStation";
import { STATIONS } from "@/lib/scenes";
import { bounceFall, easeInOutCubic, range, rng } from "@/lib/math";
import { oilSurface } from "@/shaders/surfaces";
import { useShader } from "@/hooks/useShader";
import { useExperience } from "@/lib/store";
import { pieceGeometry } from "../objects/geometries";
import { mats } from "../objects/materials";
import { SpiceSwirl, type SwirlDrive } from "../objects/Effects";

const SURFACE_Y = 0.86;

/**
 * Chapter VII — Pickle Creation. Mango pieces rain into the masala, then rise
 * in a helical vortex choreography, getting coated in fiery gold before
 * settling into a glossy mound. A wooden ladle folds the mixture.
 */
export function Creation() {
  const quality = useExperience((s) => s.quality);
  const COUNT = quality === "high" ? 240 : 120;
  const local = useRef(0);
  const swirl = useRef<SwirlDrive>({ progress: 0, explode: 0, opacity: 0 });
  const ref = useStation(6, 6, (p) => {
    local.current = p;
    swirl.current.progress = p * 0.6;
    swirl.current.opacity = range(p, 0.35, 0.5) * (1 - range(p, 0.9, 1)) * 0.6;
  });
  const pieces = useRef<THREE.InstancedMesh>(null);
  const ladle = useRef<THREE.Group>(null);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMix: { value: 1 },
      uSwirl: { value: 0 },
      uCenter: { value: new THREE.Vector3(...STATIONS.creation) },
      uOil: { value: new THREE.Color("#c9750f") },
      uMasala: { value: new THREE.Color("#a82a0b") },
    }),
    [],
  );
  const masalaMat = useShader({ uniforms, vertexShader: oilSurface.vertex, fragmentShader: oilSurface.fragment }, [uniforms]);
  const data = useMemo(() => {
    const r = rng(101);
    return Array.from({ length: COUNT }, (_, i) => {
      const a = r() * Math.PI * 2;
      const rr = Math.sqrt(r()) * 1.15;
      return {
        drop: new THREE.Vector3(Math.cos(a) * rr * 0.6, 4.5 + r() * 2.5, Math.sin(a) * rr * 0.6),
        land: new THREE.Vector3(Math.cos(a) * rr, SURFACE_Y, Math.sin(a) * rr),
        a,
        rr,
        delay: (i / COUNT) * 0.28,
        lane: r(),
        rot: new THREE.Euler(r() * 6, r() * 6, r() * 6),
      };
    });
  }, [COUNT]);
  const fresh = useMemo(() => new THREE.Color("#ffffff"), []);
  const coated = useMemo(() => new THREE.Color("#ff6a2a").multiplyScalar(0.95), []);
  const d = useMemo(() => new THREE.Object3D(), []);
  const c = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }) => {
    if (!ref.current?.visible || !pieces.current) return;
    const p = local.current;
    const t = clock.elapsedTime;
    uniforms.uTime.value = t;
    uniforms.uSwirl.value = t * 0.1 + p * 4;
    const dance = range(p, 0.4, 0.86);
    const env = Math.sin(dance * Math.PI); // choreography intensity envelope
    const settle = easeInOutCubic(range(p, 0.84, 1));
    data.forEach((pc, i) => {
      // 1) Drop with bounce
      const tau = (p - pc.delay) * 9;
      const f = bounceFall(tau, pc.drop.y - SURFACE_Y, 9.81, 0.22, 2);
      d.position.set(
        THREE.MathUtils.lerp(pc.drop.x, pc.land.x, Math.min(1, f.travel * 1.4)),
        SURFACE_Y + f.y,
        THREE.MathUtils.lerp(pc.drop.z, pc.land.z, Math.min(1, f.travel * 1.4)),
      );
      d.rotation.copy(pc.rot);
      // 2) Helical vortex choreography
      if (dance > 0) {
        const ang = pc.a + dance * (6 + pc.lane * 4) + t * 0.3 * env;
        const rad = pc.rr * (1 - env * 0.45) + Math.sin(dance * 12 + pc.lane * 6) * 0.08 * env;
        const lift = env * (0.4 + pc.lane * 1.8) * Math.abs(Math.sin(dance * Math.PI * 2 + pc.lane * 3));
        d.position.lerp(new THREE.Vector3(Math.cos(ang) * rad, SURFACE_Y + lift, Math.sin(ang) * rad), Math.min(1, env * 3));
        d.rotation.set(pc.rot.x + dance * 8, pc.rot.y + dance * 5, pc.rot.z);
      }
      // 3) Settle into a glossy mound
      if (settle > 0) {
        const mr = pc.rr * 0.8;
        d.position.lerp(new THREE.Vector3(Math.cos(pc.a) * mr, SURFACE_Y + (1.0 - mr) * 0.35 + pc.lane * 0.1, Math.sin(pc.a) * mr), settle);
      }
      d.scale.setScalar(0.85);
      d.updateMatrix();
      pieces.current!.setMatrixAt(i, d.matrix);
      c.copy(fresh).lerp(coated, range(p, 0.3 + pc.lane * 0.25, 0.5 + pc.lane * 0.25));
      pieces.current!.setColorAt(i, c);
    });
    pieces.current.instanceMatrix.needsUpdate = true;
    if (pieces.current.instanceColor) pieces.current.instanceColor.needsUpdate = true;
    if (ladle.current) {
      const stir = range(p, 0.35, 0.95);
      ladle.current.visible = stir > 0 && stir < 1;
      ladle.current.rotation.y = stir * Math.PI * 6;
      ladle.current.position.y = 1.9 - Math.sin(stir * Math.PI) * 0.6;
    }
  });

  const vessel = useMemo(
    () =>
      new THREE.LatheGeometry(
        [[0.001, 0], [1.0, 0], [1.35, 0.15], [1.6, 0.5], [1.7, 0.75], [1.74, 0.78]].map(([r, h]) => new THREE.Vector2(r, h)),
        64,
      ),
    [],
  );

  return (
    <group ref={ref} position={STATIONS.creation}>
      <mesh material={mats.darkWood()} position-y={0.04} receiveShadow>
        <cylinderGeometry args={[2.4, 2.5, 0.08, 48]} />
      </mesh>
      <mesh geometry={vessel} position-y={0.08} castShadow receiveShadow>
        <meshStandardMaterial color="#c9952e" metalness={1} roughness={0.2} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={SURFACE_Y - 0.02} material={masalaMat}>
        <circleGeometry args={[1.66, 64]} />
      </mesh>
      <instancedMesh ref={pieces} args={[pieceGeometry(), mats.piece(), COUNT]} castShadow frustumCulled={false} />
      {/* Wooden ladle (karchi) */}
      <group ref={ladle}>
        <group position={[0.7, 0, 0]} rotation-z={0.5}>
          <mesh material={mats.wood()} position-y={0.9}>
            <cylinderGeometry args={[0.035, 0.045, 1.8, 10]} />
          </mesh>
          <mesh material={mats.wood()} scale={[1, 0.4, 1]}>
            <sphereGeometry args={[0.2, 16, 12]} />
          </mesh>
        </group>
      </group>
      <group position-y={1.5} scale={0.45}>
        <SpiceSwirl count={quality === "high" ? 4000 : 1500} drive={swirl} size={0.8} />
      </group>
    </group>
  );
}
