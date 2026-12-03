"use client";
import { useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { birdGeometry } from "./geometries";
import { cloudTexture } from "@/lib/textures";
import { pollen } from "@/shaders/particles";
import { rng } from "@/lib/math";
import { useShader } from "@/hooks/useShader";

/** Golden-hour gradient sky dome with sun disc; `fade` blends it into fog. */
export function SkyDome({ fade }: { fade: RefObject<number> }) {
  const mesh = useRef<THREE.Mesh>(null);
  const camera = useThree((s) => s.camera);
  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color("#3f78c0") },
      uHorizon: { value: new THREE.Color("#ffb965") },
      uSunDir: { value: new THREE.Vector3(-0.35, 0.12, -0.93).normalize() },
      uSun: { value: new THREE.Color("#fff1c9") },
      uBg: { value: new THREE.Color("#000") },
      uFade: { value: 0 },
    }),
    [],
  );
  useFrame(({ scene }) => {
    if (!mesh.current) return;
    mesh.current.position.copy(camera.position);
    uniforms.uFade.value = fade.current ?? 0;
    if (scene.background instanceof THREE.Color) uniforms.uBg.value.copy(scene.background);
    mesh.current.visible = uniforms.uFade.value < 0.999;
  });
  const material = useShader(
    {
      side: THREE.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
          uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uSunDir; uniform vec3 uSun; uniform vec3 uBg; uniform float uFade;
          varying vec3 vDir;
          void main(){
            vec3 d = normalize(vDir);
            float h = max(d.y, 0.0);
            vec3 col = mix(uHorizon * 0.9, uTop, pow(h, 0.45));
            col = mix(col, uHorizon * 0.85, smoothstep(0.0, -0.1, d.y));
            float s = max(dot(d, uSunDir), 0.0);
            col += uSun * (pow(s, 900.0) * 6.0 + pow(s, 16.0) * 0.45 + pow(s, 3.0) * 0.12);
            gl_FragColor = vec4(mix(col, uBg, uFade), 1.0);
            #include <colorspace_fragment>
          }`,
    },
    [uniforms],
  );
  return (
    <mesh ref={mesh} renderOrder={-10} frustumCulled={false} material={material}>
      <sphereGeometry args={[450, 32, 16]} />
    </mesh>
  );
}

/** Soft billboard clouds drifting high above the orchard. */
export function Clouds({ count = 16 }: { count?: number }) {
  const group = useRef<THREE.Group>(null);
  const items = useMemo(() => {
    const r = rng(42);
    return Array.from({ length: count }, () => ({
      x: (r() - 0.5) * 500,
      y: 55 + r() * 45,
      z: -260 + r() * 300,
      s: 50 + r() * 70,
      speed: 0.6 + r() * 1.2,
    }));
  }, [count]);
  useFrame(({ clock }) => {
    group.current?.children.forEach((c, i) => {
      const it = items[i];
      c.position.x = ((it.x + clock.elapsedTime * it.speed + 250) % 500) - 250;
    });
  });
  return (
    <group ref={group}>
      {items.map((it, i) => (
        <sprite key={i} position={[it.x, it.y, it.z]} scale={[it.s, it.s * 0.45, 1]}>
          <spriteMaterial map={cloudTexture()} color="#ffe2bf" transparent opacity={0.8} depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
}

/** Instanced flock of birds circling above the orchard; wings flap on the GPU. */
export function Birds({ count = 36 }: { count?: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const data = useMemo(() => {
    const r = rng(9);
    return Array.from({ length: count }, (_, i) => ({
      radius: 18 + r() * 40,
      height: 18 + r() * 22,
      speed: (0.08 + r() * 0.08) * (i % 5 === 0 ? -1 : 1),
      offset: r() * Math.PI * 2,
      cx: (r() - 0.5) * 30,
      cz: -10 + (r() - 0.5) * 40,
    }));
  }, [count]);
  const geometry = useMemo(() => {
    const g = birdGeometry().clone();
    g.setAttribute("aPhase", new THREE.InstancedBufferAttribute(new Float32Array(count).map(() => Math.random() * 10), 1));
    return g;
  }, [count]);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const t = clock.elapsedTime;
    uniforms.uTime.value = t;
    data.forEach((b, i) => {
      const a = b.offset + t * b.speed;
      dummy.position.set(b.cx + Math.cos(a) * b.radius, b.height + Math.sin(t * 0.5 + i) * 1.5, b.cz + Math.sin(a) * b.radius);
      dummy.rotation.set(0, -a + (b.speed > 0 ? 0 : Math.PI), Math.sin(t + i) * 0.2);
      dummy.scale.setScalar(0.55);
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  const material = useShader(
    {
      side: THREE.DoubleSide,
      uniforms,
      vertexShader: `
          uniform float uTime; attribute float aPhase;
          void main(){
            vec3 p = position;
            p.y += abs(p.x) * sin(uTime * 9.0 + aPhase) * 0.9;
            gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
          }`,
      fragmentShader: `void main(){ gl_FragColor = vec4(0.16, 0.1, 0.07, 1.0); }`,
    },
    [uniforms],
  );
  return <instancedMesh ref={mesh} args={[geometry, material, count]} frustumCulled={false} />;
}

/** Glowing pollen / dust motes. */
export function Pollen({ count = 1200, area = [40, 12, 40] as [number, number, number], color }: { count?: number; area?: [number, number, number]; color?: string }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const rnd = new Float32Array(count * 4).map(() => Math.random());
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute("aRandom", new THREE.BufferAttribute(rnd, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.max(...area));
    return g;
  }, [count, area]);
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uPixelRatio: { value: 1 }, uArea: { value: new THREE.Vector3(...area) } }),
    [area],
  );
  const frag = useMemo(
    () => (color ? pollen.fragment.replace("gl_FragColor = vec4(vColor", `gl_FragColor = vec4(vec3(${new THREE.Color(color).toArray().map((v) => v.toFixed(3)).join(",")})`) : pollen.fragment),
    [color],
  );
  useFrame(({ clock, gl }) => {
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uPixelRatio.value = gl.getPixelRatio();
  });
  const material = useShader(
    { uniforms, vertexShader: pollen.vertex, fragmentShader: frag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending },
    [uniforms, frag],
  );
  return <points geometry={geo} material={material} frustumCulled={false} />;
}
