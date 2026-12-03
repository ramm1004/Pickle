"use client";
import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useStation } from "@/hooks/useStation";
import { useExperience } from "@/lib/store";
import { bounceFall, clamp, easeInOutCubic, lerp, range, rng } from "@/lib/math";
import { canopyGeometry, leafGeometry, mangoGeometry, trunkGeometry } from "../objects/geometries";
import { mats } from "../objects/materials";
import { grassTexture } from "@/lib/textures";
import { Basket } from "../objects/Basket";
import { Worker, type WorkerPose } from "../objects/Worker";
import { Birds, Clouds, Pollen } from "../objects/Atmosphere";
import { GodRay } from "../objects/Effects";

/**
 * Chapters I & II — The Orchard and The Harvest.
 * Hundreds of instanced mango trees (two LOD tiers), wind-swept grass, a hero
 * tree whose mangoes sway, break free and fall with scroll-scrubbed bounce
 * physics, and pickers who gather them into bamboo baskets.
 */
export function Orchard() {
  const quality = useExperience((s) => s.quality);
  const hi = quality === "high";
  const q = useRef(0);
  const ref = useStation(0, 1, (local) => (q.current = local), 0.02);
  return (
    <group ref={ref}>
      <Ground />
      <Grass count={hi ? 18000 : 5000} />
      <Forest hi={hi} />
      <HeroTree progress={q} />
      <HeroFoliage count={hi ? 3200 : 1000} />
      <Harvest progress={q} />
      <Birds count={hi ? 40 : 18} />
      <Clouds count={hi ? 18 : 10} />
      <group position={[0, 2, 4]}>
        <Pollen count={hi ? 1600 : 500} area={[36, 10, 36]} />
      </group>
      {/* Sun shafts slicing through the canopy */}
      <GodRay position={[-2.5, 4.5, -3]} rotation={[0.25, 0, -0.45]} height={9} radius={2.2} opacity={0.07} color="#ffcf80" />
    </group>
  );
}

function Ground() {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 135]} receiveShadow>
        <planeGeometry args={[900, 330]} />
        <meshStandardMaterial map={grassTexture()} roughness={0.95} color="#c8d6a0" />
      </mesh>
    </group>
  );
}

function Grass({ count }: { count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.07, 0.55, 1, 4);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) + 0.275;
      p.setXYZ(i, p.getX(i) * (1 - y / 0.6), y, Math.pow(y, 2) * 0.25);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  useFrame(() => {
    if (!mesh.current || mesh.current.userData.init) return;
    mesh.current.userData.init = true;
    const r = rng(3);
    const d = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const a = r() * Math.PI * 2;
      const rad = Math.sqrt(r()) * 24;
      d.position.set(Math.cos(a) * rad + 1, 0, Math.sin(a) * rad + 5);
      d.rotation.set(0, r() * Math.PI, 0);
      d.scale.setScalar(0.6 + r() * 0.9);
      d.updateMatrix();
      mesh.current.setMatrixAt(i, d.matrix);
      col.setHSL(0.2 + r() * 0.08, 0.55, 0.22 + r() * 0.18);
      mesh.current.setColorAt(i, col);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[geo, mats.grassBlade(), count]} frustumCulled={false} receiveShadow />;
}

/** Orchard rows. Near trees get detailed canopies + shadows, far trees are low-poly. */
function Forest({ hi }: { hi: boolean }) {
  const { near, far } = useMemo(() => {
    const r = rng(11);
    const near: THREE.Matrix4[] = [];
    const far: THREE.Matrix4[] = [];
    const d = new THREE.Object3D();
    const keep = hi ? 0.55 : 0.22;
    for (let x = -216; x <= 216; x += 9)
      for (let z = -27; z <= 290; z += 9) {
        const px = x + (r() - 0.5) * 2.4;
        const pz = z + (r() - 0.5) * 2.4;
        const dist = Math.hypot(px, pz - 15);
        if (Math.abs(px) < 7.5 && pz < 75) continue; // camera corridor
        if (dist > 200 || (dist > 45 && r() > keep)) continue;
        d.position.set(px, 0, pz);
        d.rotation.set(0, r() * Math.PI * 2, 0);
        d.scale.setScalar(0.8 + r() * 0.45);
        d.updateMatrix();
        (dist < 45 ? near : far).push(d.matrix.clone());
      }
    return { near, far };
  }, [hi]);
  return (
    <>
      <TreeSet matrices={near} detail={hi ? 3 : 2} shadows />
      <TreeSet matrices={far} detail={hi ? 1 : 0} />
    </>
  );
}

function TreeSet({ matrices, detail, shadows = false }: { matrices: THREE.Matrix4[]; detail: number; shadows?: boolean }) {
  const trunks = useRef<THREE.InstancedMesh>(null);
  const canopies = useRef<THREE.InstancedMesh>(null);
  useFrame(() => {
    if (!trunks.current || !canopies.current || canopies.current.userData.init) return;
    canopies.current.userData.init = true;
    const col = new THREE.Color();
    matrices.forEach((m, i) => {
      trunks.current!.setMatrixAt(i, m);
      canopies.current!.setMatrixAt(i, m);
      col.setHSL(0.27 + Math.sin(i * 12.3) * 0.05, 0.45, 0.5 + Math.cos(i * 7.1) * 0.12);
      canopies.current!.setColorAt(i, col.multiplyScalar(1.6));
    });
    trunks.current.instanceMatrix.needsUpdate = true;
    canopies.current.instanceMatrix.needsUpdate = true;
    if (canopies.current.instanceColor) canopies.current.instanceColor.needsUpdate = true;
    trunks.current.computeBoundingSphere();
    canopies.current.computeBoundingSphere();
  });
  return (
    <>
      <instancedMesh ref={trunks} args={[trunkGeometry(), mats.trunk(), matrices.length]} castShadow={shadows} />
      <instancedMesh ref={canopies} args={[canopyGeometry(detail), mats.canopy(), matrices.length]} castShadow={shadows} receiveShadow={shadows} />
    </>
  );
}

/* ------------------------------------------------------------------------ */
/* Hero tree + falling mangoes                                              */
/* ------------------------------------------------------------------------ */

const HANGING = 34;
const FALLERS = 7;
const BASKET_POS = new THREE.Vector3(1.35, 0, 3.0);
const PICKER_SPOT = new THREE.Vector3(0.55, 0, 3.35);

interface MangoData {
  start: THREE.Vector3;
  land: THREE.Vector3;
  spin: number;
  phase: number;
  basketOffset: THREE.Vector3;
}

function useMangoes(): MangoData[] {
  return useMemo(() => {
    const r = rng(21);
    const out: MangoData[] = [];
    for (let i = 0; i < HANGING; i++) {
      const faller = i < FALLERS;
      // Fallers hang on the camera-facing side so their fall is visible
      const a = faller ? -Math.PI / 2 + (i / (FALLERS - 1) - 0.5) * 1.6 + Math.PI : r() * Math.PI * 2;
      const rad = faller ? 1.6 + r() * 0.9 : 0.9 + r() * 2.3;
      const start = new THREE.Vector3(Math.sin(a) * rad, 3.0 - r() * 0.35, Math.cos(a) * rad);
      if (faller) start.z = Math.abs(start.z) + 0.6;
      const dir = new THREE.Vector3(start.x, 0, start.z).normalize();
      const land = start.clone().setY(0.13).addScaledVector(dir, 0.6 + r() * 0.8);
      const k = i;
      out.push({
        start,
        land,
        spin: (r() - 0.5) * 8,
        phase: r() * 10,
        basketOffset: new THREE.Vector3(Math.cos(k * 2.4) * 0.17 * (k ? 1 : 0), 0.24 + Math.floor(k / 4) * 0.08, Math.sin(k * 2.4) * 0.17 * (k ? 1 : 0)),
      });
    }
    return out;
  }, []);
}

/** Shared timing so the tree, picker & basket agree on what happens when. */
const T = {
  fallStart: 0.4,
  fallStagger: 0.026,
  fallSpeed: 13,
  walkIn: [0.6, 0.73] as const,
  bend: [0.73, 0.77] as const,
  collect: 0.76,
  collectStagger: 0.018,
  rise: [0.9, 0.93] as const,
  lift: [0.92, 0.97] as const,
  walkOut: [0.97, 1.08] as const,
};

function pickerState(q: number, out: WorkerPose) {
  const walkIn = easeInOutCubic(range(q, ...T.walkIn));
  const walkOut = range(q, ...T.walkOut);
  out.x = lerp(-5, PICKER_SPOT.x, walkIn);
  out.z = lerp(7.5, PICKER_SPOT.z, walkIn) - walkOut * 6;
  out.walk = (walkIn > 0 && walkIn < 1) || (walkOut > 0 && walkOut < 1) ? 1 : 0;
  out.rotY = walkOut > 0 ? Math.PI : walkIn < 1 ? Math.atan2(PICKER_SPOT.x + 5, PICKER_SPOT.z - 7.5) : Math.PI / 2;
  out.bend = range(q, ...T.bend) * (1 - range(q, ...T.rise));
  out.carry = range(q, T.lift[0], T.lift[0] + 0.02);
}

function HeroTree({ progress }: { progress: RefObject<number> }) {
  const mangoes = useMangoes();
  const mesh = useRef<THREE.InstancedMesh>(null);
  const stems = useRef<THREE.InstancedMesh>(null);
  const d = useMemo(() => new THREE.Object3D(), []);
  const pick = useMemo<WorkerPose>(() => ({ x: 0, z: 0, rotY: 0, walk: 0, bend: 0, carry: 0 }), []);

  useFrame(({ clock }) => {
    if (!mesh.current || !stems.current) return;
    const q = progress.current ?? 0;
    const t = clock.elapsedTime;
    const swayAmp = 0.04 + clamp(q / 0.4) * 0.22; // scroll intensifies the breeze
    pickerState(q, pick);
    const lift = easeInOutCubic(range(q, ...T.lift));
    const basket = new THREE.Vector3().copy(BASKET_POS).lerp(new THREE.Vector3(pick.x, 1.81, pick.z), lift);

    mangoes.forEach((m, i) => {
      const sway = Math.sin(t * 1.7 + m.phase) * swayAmp;
      const sway2 = Math.cos(t * 1.3 + m.phase) * swayAmp * 0.6;
      let fallen = false;
      if (i < FALLERS) {
        const tau = (q - (T.fallStart + i * T.fallStagger)) * T.fallSpeed;
        const collect = easeInOutCubic(range(q, T.collect + i * T.collectStagger, T.collect + i * T.collectStagger + 0.03));
        if (tau > 0) {
          fallen = true;
          const f = bounceFall(tau, m.start.y - 0.13);
          d.position.set(lerp(m.start.x, m.land.x, f.travel), 0.13 + f.y, lerp(m.start.z, m.land.z, f.travel));
          d.rotation.set(f.travel * m.spin, f.travel * 2, lerp(0, Math.PI / 2, Math.min(1, f.travel * 1.6)));
          if (collect > 0) {
            // Arc from the grass into the basket, then ride along with it
            const target = basket.clone().add(m.basketOffset);
            const from = d.position.clone();
            d.position.lerpVectors(from, target, collect);
            d.position.y += Math.sin(collect * Math.PI) * 0.9;
            d.rotation.x += collect * 3;
          }
        }
      }
      if (!fallen) {
        d.position.set(m.start.x + sway * 0.35, m.start.y + Math.abs(sway) * 0.05, m.start.z + sway2 * 0.35);
        d.rotation.set(sway2, m.phase, sway);
      }
      d.scale.setScalar(0.32);
      d.updateMatrix();
      mesh.current!.setMatrixAt(i, d.matrix);
      // Stem: visible only while hanging
      d.position.set(m.start.x + sway * 0.17, m.start.y + 0.45, m.start.z + sway2 * 0.17);
      d.rotation.set(sway2 * 0.5, 0, sway * 0.5);
      d.scale.set(1, fallen ? 0 : 1, 1);
      d.updateMatrix();
      stems.current!.setMatrixAt(i, d.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    stems.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <mesh geometry={trunkGeometry()} material={mats.trunk()} scale={1.25} castShadow receiveShadow />
      <mesh geometry={canopyGeometry(3)} material={mats.canopy()} scale={1.25} castShadow receiveShadow />
      <instancedMesh ref={mesh} args={[mangoGeometry(32), mats.mango(), HANGING]} castShadow frustumCulled={false} />
      <instancedMesh ref={stems} args={[undefined, mats.trunk(), HANGING]} frustumCulled={false}>
        <cylinderGeometry args={[0.012, 0.012, 0.5, 4]} />
      </instancedMesh>
    </group>
  );
}

/** Thousands of individual mango leaves scattered over the hero canopy. */
function HeroFoliage({ count }: { count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useFrame(() => {
    if (!mesh.current || mesh.current.userData.init) return;
    mesh.current.userData.init = true;
    const canopy = canopyGeometry(3);
    const pos = canopy.attributes.position as THREE.BufferAttribute;
    const nrm = canopy.attributes.normal as THREE.BufferAttribute;
    const r = rng(17);
    const o = new THREE.Object3D();
    const n = new THREE.Vector3();
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const k = Math.floor(r() * pos.count);
      n.fromBufferAttribute(nrm, k);
      o.position.fromBufferAttribute(pos, k).addScaledVector(n, 0.02 + r() * 0.06).multiplyScalar(1.25);
      o.lookAt(o.position.clone().add(n));
      o.rotateX(-Math.PI / 2 + (r() - 0.5) * 1.2);
      o.rotateY(r() * Math.PI * 2);
      o.scale.setScalar(0.75 + r() * 0.6);
      o.updateMatrix();
      mesh.current.setMatrixAt(i, o.matrix);
      // young copper-tinted leaves mixed with deep mature greens
      if (r() < 0.08) col.setHSL(0.07 + r() * 0.04, 0.55, 0.35);
      else col.setHSL(0.27 + r() * 0.06, 0.55 + r() * 0.2, 0.16 + r() * 0.16);
      mesh.current.setColorAt(i, col);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  });
  return <instancedMesh ref={mesh} args={[leafGeometry(), mats.foliage(), count]} castShadow receiveShadow />;
}

/* ------------------------------------------------------------------------ */
/* Pickers                                                                  */
/* ------------------------------------------------------------------------ */

function Harvest({ progress }: { progress: RefObject<number> }) {
  const basket = useRef<THREE.Group>(null);
  const pick = useMemo<WorkerPose>(() => ({ x: 0, z: 0, rotY: 0, walk: 0, bend: 0, carry: 0 }), []);

  useFrame(() => {
    const q = progress.current ?? 0;
    pickerState(q, pick);
    const lift = easeInOutCubic(range(q, ...T.lift));
    if (basket.current) {
      basket.current.position.copy(BASKET_POS).lerp(new THREE.Vector3(pick.x, 1.81, pick.z), lift);
      basket.current.position.y += Math.sin(lift * Math.PI) * 0.3;
    }
  });

  return (
    <group>
      <Worker
        palette={{ top: "#c0392b", bottom: "#f1c40f", scarf: "#e67e22", head: "#c0392b" }}
        drive={(_, out) => pickerState(progress.current ?? 0, out)}
      />
      <Basket ref={basket} />
      {/* Background pickers carrying full baskets toward the collection shed */}
      <Worker
        headBasket
        turban
        palette={{ top: "#f5f0e1", bottom: "#ffffff", scarf: "#C62828", head: "#FFB300" }}
        drive={(t, out) => {
          const s = (t * 0.9 + 4) % 34;
          out.x = -3.6 + Math.sin(s * 0.2) * 0.4;
          out.z = 15 - s;
          out.rotY = Math.PI;
          out.walk = 1;
          out.bend = 0;
          out.carry = 1;
        }}
      />
      <Worker
        headBasket
        palette={{ top: "#1B5E20", bottom: "#C62828", scarf: "#FFC107", head: "#1B5E20" }}
        drive={(t, out) => {
          const s = (t * 0.8 + 19) % 34;
          out.x = 4.6 + Math.sin(s * 0.25) * 0.3;
          out.z = 13 - s;
          out.rotY = Math.PI;
          out.walk = 1;
          out.bend = 0;
          out.carry = 1;
        }}
      />
      <Worker
        palette={{ top: "#8e44ad", bottom: "#f39c12", scarf: "#e91e63", head: "#8e44ad" }}
        drive={(t, out) => {
          out.x = -6.5;
          out.z = -1.5;
          out.rotY = 0.6;
          out.walk = 0;
          out.bend = 0.5 + Math.sin(t * 0.9) * 0.5;
          out.carry = 0;
        }}
      />
      <group position={[-5.8, 0, -0.9]}>
        <Basket filled={7} />
      </group>
    </group>
  );
}
