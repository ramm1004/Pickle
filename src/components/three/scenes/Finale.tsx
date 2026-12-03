"use client";
import { useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useStation } from "@/hooks/useStation";
import { STATIONS } from "@/lib/scenes";
import { easeInOutCubic, range, rng } from "@/lib/math";
import { sampleLogoPoints } from "@/lib/textures";
import { rootLines } from "@/shaders/surfaces";
import { useShader } from "@/hooks/useShader";
import { useExperience } from "@/lib/store";
import { mangoGeometry } from "../objects/geometries";
import { mats } from "../objects/materials";
import { Pollen } from "../objects/Atmosphere";

const LOGO_WIDTH = 24;

/**
 * Chapter XII — Finale. Thousands of mangoes stream in from every direction
 * and choreograph themselves into the brand logo (sampled from the wordmark
 * at runtime). Golden tree roots grow beneath it and curl into ornamental
 * filigree, framed by a rising dawn sun.
 */
export function Finale() {
  const quality = useExperience((s) => s.quality);
  const local = useRef(0);
  const ref = useStation(11, 11, (p) => (local.current = p), 0.06);
  const viewport = useThree((s) => s.size);
  const portrait = viewport.width / viewport.height < 0.8;

  return (
    <group ref={ref} position={[STATIONS.finale[0], STATIONS.finale[1] + (portrait ? 3 : 0), STATIONS.finale[2]]} scale={portrait ? 0.55 : 1}>
      <DawnSun progress={local} />
      <LogoMangoes count={quality === "high" ? 2800 : 1300} progress={local} />
      <Roots progress={local} />
      <Pollen count={quality === "high" ? 900 : 300} area={[40, 20, 10]} color="#ffcf7a" />
    </group>
  );
}

function LogoMangoes({ count, progress }: { count: number; progress: RefObject<number> }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const data = useMemo(() => {
    const target = sampleLogoPoints(count, LOGO_WIDTH);
    const n = target.length / 3;
    const r = rng(404);
    return Array.from({ length: n }, (_, i) => {
      const tx = target[i * 3];
      const ty = target[i * 3 + 1];
      const tz = target[i * 3 + 2];
      const theta = r() * Math.PI * 2;
      const phi = Math.acos(2 * r() - 1);
      const R = 25 + r() * 25;
      return {
        from: new THREE.Vector3(Math.sin(phi) * Math.cos(theta) * R, Math.cos(phi) * R * 0.6 - 10, Math.sin(phi) * Math.sin(theta) * R * 0.5 + 6),
        to: new THREE.Vector3(tx, ty, tz),
        nx: (tx / LOGO_WIDTH + 0.5) * 0.85 + r() * 0.15,
        rot: new THREE.Euler(r() * 6, r() * 6, r() * 6),
        final: new THREE.Euler(0.3 + (r() - 0.5) * 0.6, (r() - 0.5) * 1.2, -0.5 + (r() - 0.5) * 0.6),
        s: 0.15 + r() * 0.05,
      };
    });
  }, [count]);
  const d = useMemo(() => new THREE.Object3D(), []);
  const qa = useMemo(() => new THREE.Quaternion(), []);
  const qb = useMemo(() => new THREE.Quaternion(), []);
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const p = progress.current ?? 0;
    const t = clock.elapsedTime;
    data.forEach((m, i) => {
      const f = easeInOutCubic(range(p, 0.02 + m.nx * 0.3, 0.3 + m.nx * 0.3));
      d.position.lerpVectors(m.from, m.to, f);
      // Swooping arc on the way in + a gentle breathing ripple once formed
      d.position.y += Math.sin(f * Math.PI) * 4;
      d.position.z += Math.sin(t * 1.2 + m.to.x * 0.4) * 0.12 * f;
      qa.setFromEuler(m.rot);
      qb.setFromEuler(m.final);
      d.quaternion.slerpQuaternions(qa, qb, f);
      d.scale.setScalar(m.s * (0.4 + f * 0.6));
      d.updateMatrix();
      mesh.current!.setMatrixAt(i, d.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[mangoGeometry(14, "ripe"), mats.mango(), data.length]} frustumCulled={false} />;
}

/** Recursively grown, mirrored root filigree rendered as tapered tubes. */
function Roots({ progress }: { progress: RefObject<number> }) {
  const geo = useMemo(() => {
    const r = rng(8);
    const parts: THREE.BufferGeometry[] = [];
    let maxDist = 0;
    const branches: { pts: THREE.Vector3[]; start: number; radius: number }[] = [];
    const grow = (origin: THREE.Vector3, angle: number, len: number, depth: number, dist: number, curl: number) => {
      const pts = [origin.clone()];
      let a = angle;
      const steps = 14;
      const p = origin.clone();
      for (let i = 0; i < steps; i++) {
        a += curl * (depth > 2 ? 2.2 : 1) * (i / steps);
        p.add(new THREE.Vector3(Math.cos(a), Math.sin(a), 0).multiplyScalar(len / steps));
        pts.push(p.clone());
      }
      const total = dist + len;
      maxDist = Math.max(maxDist, total);
      branches.push({ pts, start: dist, radius: 0.09 * Math.pow(0.68, depth) });
      if (depth < 4) {
        const at = pts[Math.floor(steps * (0.5 + r() * 0.4))];
        grow(at, a - 0.5 - r() * 0.4, len * 0.66, depth + 1, dist + len * 0.7, curl * 1.3);
        grow(at, a + 0.4 + r() * 0.3, len * 0.6, depth + 1, dist + len * 0.7, -curl * 1.2);
      }
    };
    // Main roots fan out to the right; the result is mirrored for symmetry.
    grow(new THREE.Vector3(0, -4.2, 0), -Math.PI / 2 + 0.2, 4.5, 0, 0, 0.4);
    grow(new THREE.Vector3(0.3, -4.2, 0), -0.25, 6.5, 0, 0, -0.35);
    grow(new THREE.Vector3(0, 4.6, 0), 0.15, 5.5, 1, 0, 0.5);
    for (const b of branches) {
      for (const mirror of [1, -1]) {
        const curve = new THREE.CatmullRomCurve3(b.pts.map((v) => new THREE.Vector3(v.x * mirror, v.y, v.z)));
        const len = curve.getLength();
        const tube = new THREE.TubeGeometry(curve, 32, b.radius, 6, false);
        const uv = tube.attributes.uv as THREE.BufferAttribute;
        const dist = new Float32Array(uv.count);
        for (let i = 0; i < uv.count; i++) dist[i] = (b.start + uv.getX(i) * len) / maxDist;
        tube.setAttribute("aDist", new THREE.BufferAttribute(dist, 1));
        tube.deleteAttribute("normal");
        tube.deleteAttribute("uv");
        parts.push(tube);
      }
    }
    return mergeGeometries(parts)!;
  }, []);
  const uniforms = useMemo(() => ({ uGrow: { value: 0 }, uColor: { value: new THREE.Color("#e8b14a") }, uTime: { value: 0 } }), []);
  useFrame(({ clock }) => {
    uniforms.uGrow.value = range(progress.current ?? 0, 0.3, 0.9) * 1.02;
    uniforms.uTime.value = clock.elapsedTime;
  });
  const material = useShader({ uniforms, vertexShader: rootLines.vertex, fragmentShader: rootLines.fragment, transparent: true }, [uniforms]);
  return <mesh geometry={geo} material={material} frustumCulled={false} />;
}

function DawnSun({ progress }: { progress: RefObject<number> }) {
  const uniforms = useMemo(() => ({ uRise: { value: 0 } }), []);
  useFrame(() => (uniforms.uRise.value = range(progress.current ?? 0, 0, 0.7)));
  const material = useShader(
    {
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
          uniform float uRise; varying vec2 vUv;
          void main(){
            vec2 c = vec2(0.5, mix(0.3, 0.62, uRise));
            vec2 d = (vUv - c) * vec2(1.5, 1.0);
            float r = length(d);
            float disc = smoothstep(0.045, 0.04, r);
            float glow = exp(-r * 7.0) * 0.45 + exp(-r * 2.5) * 0.12;
            vec3 col = vec3(1.0, 0.62, 0.22) * glow + vec3(1.0, 0.85, 0.6) * disc * 0.6;
            float edge = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x) * smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.75, vUv.y);
            gl_FragColor = vec4(col * uRise * edge, 1.0);
          }`,
    },
    [uniforms],
  );
  return (
    <mesh position={[0, 0, -14]} material={material}>
      <planeGeometry args={[140, 90]} />
    </mesh>
  );
}
