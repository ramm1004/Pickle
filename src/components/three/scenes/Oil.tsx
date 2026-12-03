"use client";
import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useStation } from "@/hooks/useStation";
import { STATIONS } from "@/lib/scenes";
import { easeInOutCubic, lerp, range } from "@/lib/math";
import { oilSurface } from "@/shaders/surfaces";
import { SOFT_POINT_FRAG } from "@/shaders/common";
import { useShader } from "@/hooks/useShader";
import { mats } from "../objects/materials";
import { Stream, type StreamDrive } from "../objects/Effects";
import { Pollen } from "../objects/Atmosphere";

/** Kadai (wok) profile; radius at height is used to size the rising oil disc. */
const KADAI: [number, number][] = [
  [0.001, 0], [0.7, 0], [1.05, 0.18], [1.25, 0.42], [1.32, 0.55], [1.36, 0.58],
];
const radiusAt = (h: number) => {
  for (let i = 1; i < KADAI.length; i++) {
    const [r0, h0] = KADAI[i - 1];
    const [r1, h1] = KADAI[i];
    if (h <= h1) return lerp(r0, r1, (h - h0) / (h1 - h0));
  }
  return KADAI[KADAI.length - 1][0];
};
const BASE_Y = 0.5;
const POUR_X = -0.45;

/**
 * Chapter VI — Oil. Cold-pressed mustard oil pours in slow motion from a brass
 * lota into a copper kadai. The oil rises, ripples and turns glossy; spices
 * sprinkle in and swirl into a rich masala.
 */
export function Oil() {
  const local = useRef(0);
  const stream = useRef<StreamDrive>({ flow: 0, opacity: 0.95 });
  const ref = useStation(5, 5, (p) => {
    local.current = p;
    stream.current.flow = range(p, 0.12, 0.3) * (1 - range(p, 0.8, 0.9));
    stream.current.opacity = 0.95 * (1 - range(p, 0.82, 0.9));
  });
  const lota = useRef<THREE.Group>(null);
  const oil = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMix: { value: 0 },
      uSwirl: { value: 0 },
      uCenter: { value: new THREE.Vector3(...STATIONS.oil) },
      uOil: { value: new THREE.Color("#c98a10") },
      uMasala: { value: new THREE.Color("#b32d0c") },
    }),
    [],
  );
  const oilMat = useShader({ uniforms, vertexShader: oilSurface.vertex, fragmentShader: oilSurface.fragment }, [uniforms]);
  const kadaiGeo = useMemo(() => new THREE.LatheGeometry(KADAI.map(([r, h]) => new THREE.Vector2(r, h)), 64), []);
  const lotaGeo = useMemo(
    () =>
      new THREE.LatheGeometry(
        [
          [0.001, 0], [0.22, 0], [0.38, 0.12], [0.45, 0.3], [0.4, 0.5], [0.24, 0.62], [0.2, 0.72], [0.27, 0.8], [0.28, 0.82],
        ].map(([r, h]) => new THREE.Vector2(r, h)),
        40,
      ),
    [],
  );

  useFrame(({ clock }) => {
    if (!ref.current?.visible) return;
    const p = local.current;
    const t = clock.elapsedTime;
    uniforms.uTime.value = t;
    uniforms.uMix.value = easeInOutCubic(range(p, 0.45, 0.95));
    uniforms.uSwirl.value = t * 0.15 + p * 3;
    const level = lerp(0.06, 0.44, easeInOutCubic(range(p, 0.18, 0.85)));
    if (oil.current) {
      const r = radiusAt(level) - 0.01;
      oil.current.position.y = BASE_Y + level;
      oil.current.scale.set(r, r, 1);
      oil.current.visible = p > 0.16;
    }
    if (lota.current) {
      const tilt = easeInOutCubic(range(p, 0, 0.2)) * (1 - easeInOutCubic(range(p, 0.85, 1)));
      lota.current.rotation.z = lerp(-0.5, -2.05, tilt);
      lota.current.position.y = 3.3 + (1 - tilt) * 0.3;
    }
  });

  return (
    <group ref={ref} position={STATIONS.oil}>
      {/* Stone hearth */}
      <mesh material={mats.darkWood()} position-y={0.24} receiveShadow castShadow>
        <cylinderGeometry args={[1.7, 1.85, 0.48, 48]} />
      </mesh>
      <mesh geometry={kadaiGeo} position-y={BASE_Y} castShadow receiveShadow>
        <meshStandardMaterial color="#b8643a" metalness={1} roughness={0.28} side={THREE.DoubleSide} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} material={mats.copper()} position={[s * 1.42, BASE_Y + 0.5, 0]} rotation-y={s > 0 ? 0 : Math.PI}>
          <torusGeometry args={[0.13, 0.03, 8, 16, Math.PI]} />
        </mesh>
      ))}
      <mesh ref={oil} rotation-x={-Math.PI / 2} material={oilMat}>
        <circleGeometry args={[1, 64]} />
      </mesh>
      {/* Brass lota that tilts to pour */}
      <group ref={lota} position={[POUR_X, 3.3, 0]}>
        <mesh geometry={lotaGeo} material={mats.brass()} position-y={-0.82} castShadow />
      </group>
      <Stream position={[POUR_X + 0.02, 1.95, 0]} length={2.7} radius={[0.035, 0.06]} color="#c47d0a" highlight="#ffe28a" speed={2.2} drive={stream} />
      <SpiceSprinkle progress={local} />
      <group position={[0, 1.6, 0]}>
        <Pollen count={260} area={[2.4, 2, 2.4]} color="#ffb347" />
      </group>
    </group>
  );
}

/** Masala powder sprinkling into the oil from above. */
function SpiceSprinkle({ progress }: { progress: RefObject<number> }) {
  const count = 1400;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const palette = ["#C62828", "#FFB300", "#e65100", "#7a2e0e"].map((c) => new THREE.Color(c));
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) col.set(palette[i % 4].toArray(), i * 3);
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute("aRandom", new THREE.BufferAttribute(new Float32Array(count * 4).map(() => Math.random()), 4));
    g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    return g;
  }, []);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uAmount: { value: 0 }, uPixelRatio: { value: 1 } }), []);
  useFrame(({ clock, gl }) => {
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uPixelRatio.value = gl.getPixelRatio();
    const p = progress.current ?? 0;
    uniforms.uAmount.value = range(p, 0.4, 0.5) * (1 - range(p, 0.85, 0.95));
  });
  const material = useShader(
    {
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
          uniform float uTime; uniform float uAmount; uniform float uPixelRatio;
          attribute vec4 aRandom; attribute vec3 aColor;
          varying vec3 vColor; varying float vAlpha;
          void main(){
            float fall = mod(uTime * (0.6 + aRandom.w * 0.6) + aRandom.z * 3.0, 3.0);
            float a = aRandom.x * 6.2831; float r = sqrt(aRandom.y) * 0.35 + fall * 0.08;
            vec3 p = vec3(0.35 + cos(a) * r, 3.6 - fall, 0.25 + sin(a) * r);
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = (1.5 + aRandom.w * 2.5) * uPixelRatio * (10.0 / -mv.z);
            vColor = aColor;
            vAlpha = uAmount * smoothstep(3.0, 2.7, fall) * step(0.0, p.y - 0.9);
          }`,
      fragmentShader: SOFT_POINT_FRAG,
    },
    [uniforms],
  );
  return <points geometry={geo} material={material} frustumCulled={false} />;
}
