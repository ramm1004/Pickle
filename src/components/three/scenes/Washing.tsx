"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useStation } from "@/hooks/useStation";
import { STATIONS } from "@/lib/scenes";
import { range, rng } from "@/lib/math";
import { beltTexture } from "@/lib/textures";
import { waterSurface } from "@/shaders/surfaces";
import { useShader } from "@/hooks/useShader";
import { mangoGeometry } from "../objects/geometries";
import { mats } from "../objects/materials";
import { Splash, Stream, type StreamDrive } from "../objects/Effects";

const BELT_Y = 1.05;
const NOZZLES: [number, number, number][] = [-1.6, -0.8, 0, 0.8, 1.6].map((x) => [x, BELT_Y + 0.12, 0]);

/**
 * Chapter III — Washing. Stainless conveyor with rollers, mangoes riding
 * under a spring-water shower bar, procedural water streams, splash droplets
 * and a rippling, reflective rinse basin with bobbing fruit.
 */
export function Washing() {
  const local = useRef(0);
  const splash = useRef(0);
  const flow = useRef<StreamDrive>({ flow: 0, opacity: 0.9 });
  const ref = useStation(2, 2, (p) => {
    local.current = p;
    flow.current.flow = range(p, 0.05, 0.3);
    splash.current = range(p, 0.2, 0.35);
  });
  const belt = useMemo(() => {
    const t = beltTexture().clone();
    t.needsUpdate = true;
    return t;
  }, []);
  const mangoes = useRef<THREE.InstancedMesh>(null);
  const floaters = useRef<THREE.InstancedMesh>(null);
  const rollers = useRef<THREE.Group>(null);
  const waterUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color("#0c3b47") },
      uShallow: { value: new THREE.Color("#2f8a96") },
      uSky: { value: new THREE.Color("#bfe9ef") },
    }),
    [],
  );
  const waterMat = useShader({ uniforms: waterUniforms, vertexShader: waterSurface.vertex, fragmentShader: waterSurface.fragment, transparent: true }, [waterUniforms]);
  const rand = useMemo(() => {
    const r = rng(5);
    return Array.from({ length: 16 }, () => [r(), r(), r()]);
  }, []);
  const d = useMemo(() => new THREE.Object3D(), []);
  const COUNT = 14;

  useFrame(({ clock }) => {
    if (!ref.current?.visible) return;
    const t = clock.elapsedTime;
    waterUniforms.uTime.value = t;
    // Belt motion = gentle constant drive + scroll-driven travel
    const travel = t * 0.35 + local.current * 6;
    belt.offset.x = -travel * 1.0;
    rollers.current?.children.forEach((r) => (r.rotation.x = -travel * 6));
    if (mangoes.current) {
      for (let i = 0; i < COUNT; i++) {
        const x = (((i * 0.78 + travel) % (COUNT * 0.78)) + COUNT * 0.78) % (COUNT * 0.78) - 5.3;
        d.position.set(x, BELT_Y + 0.2, (rand[i][0] - 0.5) * 0.5);
        d.rotation.set(rand[i][1] * 6, rand[i][2] * 6, Math.PI / 2 - x * 0.8);
        d.scale.setScalar(0.34);
        d.updateMatrix();
        mangoes.current.setMatrixAt(i, d.matrix);
      }
      mangoes.current.instanceMatrix.needsUpdate = true;
    }
    if (floaters.current) {
      for (let i = 0; i < 8; i++) {
        const [a, b, c] = rand[i + 8];
        d.position.set(-4.8 + i * 1.3 + Math.sin(t * 0.4 + a * 6) * 0.2, 0.62 + Math.sin(t * 1.5 + b * 6) * 0.03, 1.4 + c * 0.6);
        d.rotation.set(Math.PI / 2 + Math.sin(t + a) * 0.2, t * 0.2 + b * 6, Math.cos(t + c) * 0.2);
        d.scale.setScalar(0.32);
        d.updateMatrix();
        floaters.current.setMatrixAt(i, d.matrix);
      }
      floaters.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={ref} position={STATIONS.washing}>
      {/* Pavilion: pillars & beams frame the station */}
      {[-6, 6].map((x) =>
        [-3, 3].map((z) => (
          <mesh key={`${x}${z}`} material={mats.darkWood()} position={[x, 2.5, z]} castShadow>
            <boxGeometry args={[0.3, 5, 0.3]} />
          </mesh>
        )),
      )}
      {[-3, 3].map((z) => (
        <mesh key={z} material={mats.darkWood()} position={[0, 5, z]}>
          <boxGeometry args={[12.6, 0.3, 0.3]} />
        </mesh>
      ))}
      {/* Conveyor */}
      <mesh material={mats.steel()} position={[0, BELT_Y - 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[11, 0.18, 1.3]} />
      </mesh>
      <mesh position={[0, BELT_Y - 0.02, 0]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[10.8, 1.1]} />
        <meshStandardMaterial map={belt} roughness={0.5} metalness={0.3} />
      </mesh>
      <group ref={rollers}>
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} material={mats.darkSteel()} position={[-5.2 + i * 0.95, BELT_Y - 0.2, 0]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.08, 0.08, 1.35, 12]} />
          </mesh>
        ))}
      </group>
      {[-5, 5].map((x) => (
        <mesh key={x} material={mats.steel()} position={[x, (BELT_Y - 0.2) / 2, 0]}>
          <boxGeometry args={[0.12, BELT_Y - 0.2, 1.1]} />
        </mesh>
      ))}
      <instancedMesh ref={mangoes} args={[mangoGeometry(28), mats.mangoWet(), COUNT]} castShadow frustumCulled={false} />

      {/* Shower bar + water streams */}
      <mesh material={mats.steel()} position={[0, 3.2, 0]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.07, 0.07, 4.2, 16]} />
      </mesh>
      {NOZZLES.map(([x], i) => (
        <group key={i}>
          <mesh material={mats.steel()} position={[x, 3.08, 0]}>
            <cylinderGeometry args={[0.05, 0.08, 0.16, 12]} />
          </mesh>
          <Stream
            position={[x, (3.0 + BELT_Y + 0.2) / 2, 0]}
            length={3.0 - BELT_Y - 0.2}
            radius={[0.04, 0.09]}
            color="#a8e4f0"
            highlight="#ffffff"
            speed={6}
            drive={flow}
          />
        </group>
      ))}
      <Splash origins={NOZZLES} perOrigin={240} intensity={splash} size={0.45} />

      {/* Rinse basin with rippling water */}
      <group position={[0, 0, 1.7]}>
        <mesh material={mats.steel()} position={[0, 0.02, 0]} receiveShadow>
          <boxGeometry args={[11.4, 0.04, 1.6]} />
        </mesh>
        {[
          [0, 0.35, 0.8, 11.4, 0.7, 0.06],
          [0, 0.35, -0.8, 11.4, 0.7, 0.06],
          [5.7, 0.35, 0, 0.06, 0.7, 1.6],
          [-5.7, 0.35, 0, 0.06, 0.7, 1.6],
        ].map(([x, y, z, w, h, dd], i) => (
          <mesh key={i} material={mats.steel()} position={[x, y, z]}>
            <boxGeometry args={[w, h, dd]} />
          </mesh>
        ))}
        <mesh rotation-x={-Math.PI / 2} position-y={0.6} material={waterMat}>
          <planeGeometry args={[11.3, 1.5, 120, 16]} />
        </mesh>
      </group>
      <instancedMesh ref={floaters} args={[mangoGeometry(28), mats.mangoWet(), 8]} frustumCulled={false} />
    </group>
  );
}
