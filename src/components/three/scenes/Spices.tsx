"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useStation } from "@/hooks/useStation";
import { STATIONS } from "@/lib/scenes";
import { easeInOutCubic, range, rng } from "@/lib/math";
import { useExperience } from "@/lib/store";
import { mats } from "../objects/materials";
import { SpiceSwirl, type SwirlDrive } from "../objects/Effects";

type Kind = "chilli" | "turmeric" | "mustard" | "fenugreek" | "salt" | "dried";
const BOWLS: { kind: Kind; label: string }[] = [
  { kind: "chilli", label: "Kashmiri chilli" },
  { kind: "turmeric", label: "Salem turmeric" },
  { kind: "mustard", label: "Black mustard" },
  { kind: "fenugreek", label: "Fenugreek" },
  { kind: "salt", label: "Rock salt" },
  { kind: "dried", label: "Guntur chillies" },
];
const RING = 2.7;

/**
 * Chapter V — The Spice Experience. Six brass bowls float in a slowly
 * rotating ring while loose chillies and bay leaves orbit. A GPU particle
 * galaxy swirls through them and finally erupts in an artistic explosion of
 * red, gold and orange powder.
 */
export function Spices() {
  const quality = useExperience((s) => s.quality);
  const swirl = useRef<SwirlDrive>({ progress: 0, explode: 0, opacity: 0 });
  const local = useRef(0);
  const ref = useStation(4, 4, (p) => {
    local.current = p;
    swirl.current.progress = p;
    swirl.current.opacity = range(p, 0, 0.2);
    swirl.current.explode = easeInOutCubic(range(p, 0.6, 0.9));
  });
  const ring = useRef<THREE.Group>(null);
  const loose = useRef<THREE.InstancedMesh>(null);
  const leaves = useRef<THREE.InstancedMesh>(null);
  const looseData = useMemo(() => {
    const r = rng(31);
    return Array.from({ length: 60 }, () => ({ r: 1.2 + r() * 4, a: r() * 6.28, h: (r() - 0.5) * 3, s: 0.2 + r() * 0.4, rot: r() * 6 }));
  }, []);
  const d = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }) => {
    if (!ref.current?.visible) return;
    const t = clock.elapsedTime;
    const p = local.current;
    const ex = swirl.current.explode;
    if (ring.current) {
      ring.current.rotation.y = p * 1.6 + t * 0.06;
      ring.current.children.forEach((bowl, i) => {
        bowl.position.y = Math.sin(t * 0.9 + i) * 0.15 + ex * (i % 2 ? 0.5 : -0.4);
        const a = (i / BOWLS.length) * Math.PI * 2;
        const r = RING + ex * 0.5;
        bowl.position.x = Math.cos(a) * r;
        bowl.position.z = Math.sin(a) * r;
        // tilt outward as the spices erupt
        bowl.rotation.set(Math.sin(t * 0.7 + i) * 0.1, -a, ex * 0.9 + Math.cos(t * 0.6 + i) * 0.08);
      });
    }
    const set = (mesh: THREE.InstancedMesh | null, from: number, count: number, scale: number) => {
      if (!mesh) return;
      for (let i = 0; i < count; i++) {
        const L = looseData[from + i];
        const a = L.a + t * (0.25 / L.r) + p * 2;
        const r = L.r * (1 + ex * 0.8);
        d.position.set(Math.cos(a) * r, L.h + Math.sin(t + L.rot) * 0.2, Math.sin(a) * r);
        d.rotation.set(t * 0.5 + L.rot, t * 0.3 + L.rot, L.rot);
        d.scale.setScalar(L.s * scale);
        d.updateMatrix();
        mesh.setMatrixAt(i, d.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };
    set(loose.current, 0, 36, 1);
    set(leaves.current, 36, 24, 1.4);
  });

  const leafGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.5);
    s.quadraticCurveTo(0.22, 0, 0, 0.5);
    s.quadraticCurveTo(-0.22, 0, 0, -0.5);
    return new THREE.ShapeGeometry(s, 8);
  }, []);

  return (
    <group ref={ref} position={STATIONS.spices}>
      <SpiceSwirl count={quality === "high" ? 16000 : 5000} drive={swirl} size={2.2} />
      <group ref={ring}>
        {BOWLS.map((b) => (
          <SpiceBowl key={b.kind} kind={b.kind} />
        ))}
      </group>
      <instancedMesh ref={loose} args={[undefined, mats.driedChilli(), 36]} frustumCulled={false} castShadow>
        <capsuleGeometry args={[0.07, 0.45, 4, 10]} />
      </instancedMesh>
      <instancedMesh ref={leaves} args={[leafGeo, mats.leaf(), 24]} frustumCulled={false} />
    </group>
  );
}

const bowlGeo = () =>
  new THREE.LatheGeometry(
    [new THREE.Vector2(0.001, 0), new THREE.Vector2(0.3, 0), new THREE.Vector2(0.48, 0.1), new THREE.Vector2(0.58, 0.28), new THREE.Vector2(0.6, 0.31)],
    40,
  );

function SpiceBowl({ kind }: { kind: Kind }) {
  const geo = useMemo(bowlGeo, []);
  const grains = useMemo(() => {
    const r = rng(kind.length * 17);
    const m: THREE.Matrix4[] = [];
    const o = new THREE.Object3D();
    const n = kind === "salt" ? 70 : kind === "dried" ? 9 : 160;
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2;
      const rr = Math.sqrt(r()) * 0.46;
      o.position.set(Math.cos(a) * rr, 0.2 + (0.46 - rr) * 0.45 + r() * 0.05, Math.sin(a) * rr);
      o.rotation.set(r() * 6, r() * 6, r() * 6);
      o.scale.setScalar(kind === "dried" ? 1 : 0.7 + r() * 0.6);
      if (kind === "dried") o.rotation.set(Math.PI / 2 + (r() - 0.5) * 0.4, 0, a);
      o.updateMatrix();
      m.push(o.matrix.clone());
    }
    return m;
  }, [kind]);
  const inst = useRef<THREE.InstancedMesh>(null);
  useFrame(() => {
    if (!inst.current || inst.current.userData.init) return;
    inst.current.userData.init = true;
    grains.forEach((mat, i) => inst.current!.setMatrixAt(i, mat));
    inst.current.instanceMatrix.needsUpdate = true;
  });

  const powder = kind === "chilli" || kind === "turmeric";
  return (
    <group>
      <mesh geometry={geo} material={mats.brass()} castShadow receiveShadow />
      {powder ? (
        <mesh material={kind === "chilli" ? mats.chilliPowder() : mats.turmeric()} position-y={0.14} scale={[1, 0.55, 1]}>
          <sphereGeometry args={[0.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      ) : (
        <instancedMesh
          ref={inst}
          args={[
            undefined,
            kind === "mustard" ? mats.mustard() : kind === "fenugreek" ? mats.fenugreek() : kind === "salt" ? mats.salt() : mats.driedChilli(),
            grains.length,
          ]}
          frustumCulled={false}
        >
          {kind === "mustard" && <sphereGeometry args={[0.028, 8, 6]} />}
          {kind === "fenugreek" && <boxGeometry args={[0.05, 0.035, 0.03]} />}
          {kind === "salt" && <octahedronGeometry args={[0.055, 0]} />}
          {kind === "dried" && <capsuleGeometry args={[0.06, 0.38, 4, 10]} />}
        </instancedMesh>
      )}
    </group>
  );
}
