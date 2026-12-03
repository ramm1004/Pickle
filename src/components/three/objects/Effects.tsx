"use client";
import { useMemo, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { spiceSwirl, splash } from "@/shaders/particles";
import { godRay, stream } from "@/shaders/surfaces";
import { useShader } from "@/hooks/useShader";

const SPICE_PALETTE = ["#C62828", "#e0301e", "#FFB300", "#FFC107", "#ff7a1a", "#8d3b12", "#fff3d6", "#b71c1c"];

export interface SwirlDrive {
  progress: number;
  explode: number;
  opacity: number;
}

/** GPU spice galaxy — tens of thousands of powder particles in a vortex. */
export function SpiceSwirl({
  count,
  drive,
  size = 1,
  palette = SPICE_PALETTE,
}: {
  count: number;
  drive: RefObject<SwirlDrive>;
  size?: number;
  palette?: string[];
}) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const colors = new Float32Array(count * 3);
    const tmp = new THREE.Color();
    for (let i = 0; i < count; i++) {
      tmp.set(palette[i % palette.length]).offsetHSL(0, 0, (Math.random() - 0.5) * 0.1);
      colors.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute("aRandom", new THREE.BufferAttribute(new Float32Array(count * 4).map(() => Math.random()), 4));
    g.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 12);
    return g;
  }, [count, palette]);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uExplode: { value: 0 },
      uSize: { value: size },
      uPixelRatio: { value: 1 },
      uOpacity: { value: 1 },
    }),
    [size],
  );
  useFrame(({ clock, gl }) => {
    const d = drive.current;
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uPixelRatio.value = gl.getPixelRatio();
    if (d) {
      uniforms.uProgress.value = d.progress;
      uniforms.uExplode.value = d.explode;
      uniforms.uOpacity.value = d.opacity;
    }
  });
  const material = useShader(
    { uniforms, vertexShader: spiceSwirl.vertex, fragmentShader: spiceSwirl.fragment, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending },
    [uniforms],
  );
  return <points geometry={geo} material={material} frustumCulled={false} />;
}

/** Looping droplet splashes emitted from a set of origin points. */
export function Splash({
  origins,
  perOrigin = 200,
  color = "#dff6ff",
  size = 0.5,
  intensity,
}: {
  origins: [number, number, number][];
  perOrigin?: number;
  color?: string;
  size?: number;
  intensity: RefObject<number>;
}) {
  const geo = useMemo(() => {
    const n = origins.length * perOrigin;
    const g = new THREE.BufferGeometry();
    const o = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const src = origins[i % origins.length];
      o.set([src[0] + (Math.random() - 0.5) * 0.25, src[1], src[2] + (Math.random() - 0.5) * 0.25], i * 3);
    }
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("aOrigin", new THREE.BufferAttribute(o, 3));
    g.setAttribute("aRandom", new THREE.BufferAttribute(new Float32Array(n * 4).map(() => Math.random()), 4));
    return g;
  }, [origins, perOrigin]);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uIntensity: { value: 1 },
      uColor: { value: new THREE.Color(color) },
      uSize: { value: size },
    }),
    [color, size],
  );
  useFrame(({ clock, gl }) => {
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uPixelRatio.value = gl.getPixelRatio();
    uniforms.uIntensity.value = intensity.current ?? 1;
  });
  const material = useShader(
    { uniforms, vertexShader: splash.vertex, fragmentShader: splash.fragment, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending },
    [uniforms],
  );
  return <points geometry={geo} material={material} frustumCulled={false} />;
}

export interface StreamDrive {
  flow: number;
  opacity: number;
}

/** A pouring liquid column (water, oil or pickle) that can "start" pouring. */
export function Stream({
  length,
  radius = [0.05, 0.06],
  color,
  highlight,
  speed = 3,
  drive,
  position,
  rotation,
  additive = false,
}: {
  length: number;
  radius?: [number, number];
  color: string;
  highlight: string;
  speed?: number;
  drive: RefObject<StreamDrive>;
  position?: [number, number, number];
  rotation?: [number, number, number];
  additive?: boolean;
}) {
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSpeed: { value: speed },
      uColor: { value: new THREE.Color(color) },
      uHighlight: { value: new THREE.Color(highlight) },
      uOpacity: { value: 1 },
      uFlow: { value: 1 },
    }),
    [color, highlight, speed],
  );
  useFrame(({ clock }) => {
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uFlow.value = drive.current?.flow ?? 1;
    uniforms.uOpacity.value = drive.current?.opacity ?? 1;
  });
  const material = useShader(
    {
      uniforms,
      vertexShader: stream.vertex,
      fragmentShader: stream.fragment,
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    },
    [uniforms, additive],
  );
  return (
    <mesh position={position} rotation={rotation} renderOrder={3} material={material}>
      <cylinderGeometry args={[radius[0], radius[1], length, 16, 32, true]} />
    </mesh>
  );
}

/** Volumetric-looking light shaft (additive cone). */
export function GodRay({
  position,
  rotation,
  height = 8,
  radius = 2,
  color = "#ffd27a",
  opacity = 0.25,
  drive,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  height?: number;
  radius?: number;
  color?: string;
  opacity?: number;
  drive?: RefObject<number>;
}) {
  const uniforms = useMemo(
    () => ({ uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uTime: { value: 0 } }),
    [color, opacity],
  );
  useFrame(({ clock }) => {
    uniforms.uTime.value = clock.elapsedTime;
    if (drive) uniforms.uOpacity.value = opacity * (drive.current ?? 1);
  });
  const material = useShader(
    {
      uniforms,
      vertexShader: godRay.vertex,
      fragmentShader: godRay.fragment,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    },
    [uniforms],
  );
  return (
    <mesh position={position} rotation={rotation} renderOrder={5} material={material}>
      <coneGeometry args={[radius, height, 48, 1, true]} />
    </mesh>
  );
}
