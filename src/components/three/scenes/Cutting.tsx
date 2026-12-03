"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useStation } from "@/hooks/useStation";
import { STATIONS } from "@/lib/scenes";
import { easeInOutCubic, easeOutCubic, lerp, range, rng } from "@/lib/math";
import { mangoGeometry, pieceGeometry } from "../objects/geometries";
import { mats } from "../objects/materials";
import { Splash } from "../objects/Effects";
import { Pollen } from "../objects/Atmosphere";

const BOARD_Y = 1.1;
const CENTER = new THREE.Vector3(0, BOARD_Y + 0.28, 0);
const BOWL = new THREE.Vector3(1.25, BOARD_Y, 0.55);
const CHOPS = [-0.3, -0.1, 0.1, 0.3];
const CHOP_START = 0.1;
const CHOP_LEN = 0.09;

/**
 * Chapter IV — Cutting. A chef's knife chops the mango in four precise strokes;
 * the fruit separates into bite-sized pieces that burst outward in slow motion
 * with juice spray, then settle into a brass bowl.
 */
export function Cutting() {
  const local = useRef(0);
  const juice = useRef(0);
  const ref = useStation(3, 3, (p) => {
    local.current = p;
    juice.current = range(p, 0.15, 0.25) * (1 - range(p, 0.6, 0.72)) * 0.9;
  });
  const knife = useRef<THREE.Group>(null);
  const whole = useRef<THREE.Mesh>(null);
  const pieces = useRef<THREE.InstancedMesh>(null);
  const data = useMemo(() => {
    const r = rng(77);
    const out: { home: THREE.Vector3; burst: THREE.Vector3; bowl: THREE.Vector3; rot: THREE.Euler; spin: THREE.Vector3; slab: number }[] = [];
    for (let x = -0.44; x <= 0.44; x += 0.13)
      for (let y = -0.2; y <= 0.2; y += 0.13)
        for (let z = -0.18; z <= 0.18; z += 0.12) {
          if ((x / 0.48) ** 2 + (y / 0.28) ** 2 + (z / 0.24) ** 2 > 1) continue;
          const home = new THREE.Vector3(x, y * 0.9, z).add(CENTER);
          const dir = new THREE.Vector3(x, y + 0.35, z).normalize();
          const burst = home.clone().addScaledVector(dir, 0.35 + r() * 0.45).add(new THREE.Vector3(0, 0.25 + r() * 0.35, 0));
          const a = r() * Math.PI * 2;
          const rr = Math.sqrt(r()) * 0.34;
          const bowl = BOWL.clone().add(new THREE.Vector3(Math.cos(a) * rr, 0.16 + (0.34 - rr) * 0.5 + r() * 0.08, Math.sin(a) * rr));
          const slab = CHOPS.findIndex((c) => x < c);
          out.push({
            home,
            burst,
            bowl,
            rot: new THREE.Euler(r() * 6, r() * 6, r() * 6),
            spin: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(14),
            slab: slab === -1 ? CHOPS.length : slab,
          });
        }
    return out;
  }, []);
  const d = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }) => {
    if (!ref.current?.visible) return;
    const p = local.current;
    const t = clock.elapsedTime;
    // Knife choreography: hover → 4 chops → lift away
    let kx = CHOPS[0];
    let ky = 2.3 + Math.sin(t * 1.2) * 0.05;
    let kRot = 0.25;
    for (let i = 0; i < CHOPS.length; i++) {
      const c = range(p, CHOP_START + i * CHOP_LEN, CHOP_START + (i + 1) * CHOP_LEN);
      if (c > 0) {
        kx = lerp(i ? CHOPS[i - 1] : CHOPS[0], CHOPS[i], Math.min(1, c * 3));
        const stroke = Math.sin(Math.min(1, c * 1.15) * Math.PI);
        ky = lerp(2.0, BOARD_Y + 0.12, stroke);
        kRot = lerp(0.25, 0, stroke);
      }
    }
    const away = easeInOutCubic(range(p, 0.48, 0.6));
    if (knife.current) {
      knife.current.position.set(lerp(kx, -1.6, away), lerp(ky, 1.9, away), lerp(0, -0.6, away));
      knife.current.rotation.set(0, away * 0.8, kRot + away * 0.6);
    }
    const firstCut = CHOP_START + CHOP_LEN * 0.5;
    if (whole.current) whole.current.visible = p < firstCut;

    if (pieces.current) {
      pieces.current.visible = p >= firstCut;
      const burst = easeOutCubic(range(p, 0.5, 0.78)); // slow-motion ease-out
      const settle = easeInOutCubic(range(p, 0.8, 0.97));
      data.forEach((pc, i) => {
        // Slabs separate a little after each chop passes them
        const cutsPassed = CHOPS.filter((_, k) => p > CHOP_START + (k + 0.5) * CHOP_LEN).length;
        const sep = (pc.slab - CHOPS.length / 2) * 0.04 * Math.min(cutsPassed, CHOPS.length) / CHOPS.length;
        d.position.copy(pc.home).setX(pc.home.x + sep);
        d.position.lerp(pc.burst, burst);
        d.position.y -= burst * burst * 0.1;
        d.position.lerp(pc.bowl, settle);
        d.rotation.set(
          pc.rot.x * burst + pc.spin.x * burst * (1 - settle) * 0.3,
          pc.rot.y * burst + pc.spin.y * burst * (1 - settle) * 0.3,
          pc.rot.z * burst,
        );
        d.scale.setScalar(0.8);
        d.updateMatrix();
        pieces.current!.setMatrixAt(i, d.matrix);
      });
      pieces.current.instanceMatrix.needsUpdate = true;
    }
  });

  const bowlGeo = useMemo(
    () =>
      new THREE.LatheGeometry(
        [new THREE.Vector2(0.001, 0), new THREE.Vector2(0.25, 0), new THREE.Vector2(0.38, 0.06), new THREE.Vector2(0.48, 0.22), new THREE.Vector2(0.5, 0.26)],
        48,
      ),
    [],
  );

  return (
    <group ref={ref} position={STATIONS.cutting}>
      {/* Steel prep table + teak board */}
      <mesh material={mats.steel()} position={[0, BOARD_Y - 0.1, 0]} receiveShadow castShadow>
        <boxGeometry args={[4.2, 0.1, 2]} />
      </mesh>
      {[-1.9, 1.9].map((x) =>
        [-0.85, 0.85].map((z) => (
          <mesh key={`${x}${z}`} material={mats.darkSteel()} position={[x, (BOARD_Y - 0.15) / 2, z]}>
            <boxGeometry args={[0.08, BOARD_Y - 0.15, 0.08]} />
          </mesh>
        )),
      )}
      <mesh material={mats.wood()} position={[-0.1, BOARD_Y - 0.02, 0]} receiveShadow castShadow>
        <boxGeometry args={[1.9, 0.07, 1.1]} />
      </mesh>
      <mesh ref={whole} geometry={mangoGeometry(40)} material={mats.mangoWet()} position={CENTER} rotation={[Math.PI / 2, 0, Math.PI / 2]} scale={0.78} castShadow />
      <instancedMesh ref={pieces} args={[pieceGeometry(), mats.piece(), data.length]} castShadow frustumCulled={false} />
      <mesh geometry={bowlGeo} material={mats.brass()} position={BOWL} castShadow receiveShadow />
      {/* Chef's knife */}
      <group ref={knife}>
        <mesh material={mats.steel()} position={[0, 0.11, 0]} castShadow>
          <boxGeometry args={[0.012, 0.22, 0.95]} />
        </mesh>
        <mesh material={mats.darkWood()} position={[0, 0.16, 0.66]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.045, 0.05, 0.4, 12]} />
        </mesh>
      </group>
      <Splash origins={[[CENTER.x, CENTER.y, CENTER.z]]} perOrigin={500} color="#ffc94d" size={0.4} intensity={juice} />
      <group position={[0, 2, 0]}>
        <Pollen count={400} area={[6, 3, 4]} color="#ffcf6a" />
      </group>
    </group>
  );
}
