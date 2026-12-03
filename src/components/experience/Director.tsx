"use client";
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useExperience } from "@/lib/store";
import { ATMOSPHERE, CAMERA_KEYS, SCENE_COUNT, STATIONS, localProgress, sceneEnd, sceneIndexAt, sceneStart } from "@/lib/scenes";
import { WORLD_UNIFORMS } from "@/lib/wind";
import { smoothstep } from "@/lib/math";
import { SkyDome } from "../three/objects/Atmosphere";

/**
 * Returns the two chapters to blend between at global progress `p`. The last
 * 25% of each chapter cross-fades into the next so lighting & atmosphere
 * transitions are seamless.
 */
export function chapterBlend(p: number) {
  const i = sceneIndexAt(p);
  const l = localProgress(p, i);
  if (i < SCENE_COUNT - 1 && l > 0.75) return { i, j: i + 1, t: smoothstep((l - 0.75) / 0.25) };
  return { i, j: i, t: 0 };
}

/* ----------------------------------------------------------------------- */
/* Camera                                                                  */
/* ----------------------------------------------------------------------- */

/**
 * Spline camera rig. Camera keys are declared per chapter (see lib/scenes);
 * position and look-at each follow a centripetal Catmull-Rom spline that is
 * parameterised by scroll progress, then critically damped for silky motion.
 * Portrait screens use optional per-key mobile framings.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const portrait = size.width / size.height < 0.8;
  const rig = useMemo(() => {
    const times = CAMERA_KEYS.map((k) => sceneStart(k.scene) + k.at * (sceneEnd(k.scene) - sceneStart(k.scene)));
    const pick = (k: (typeof CAMERA_KEYS)[number], m: boolean) => (m && k.mobile ? k.mobile : k);
    const pos = new THREE.CatmullRomCurve3(CAMERA_KEYS.map((k) => new THREE.Vector3(...pick(k, portrait).pos)), false, "centripetal");
    const tgt = new THREE.CatmullRomCurve3(CAMERA_KEYS.map((k) => new THREE.Vector3(...pick(k, portrait).target)), false, "centripetal");
    return { times, pos, tgt };
  }, [portrait]);
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredTgt = useMemo(() => new THREE.Vector3(), []);
  const look = useRef(new THREE.Vector3(0, 5, 0));
  const init = useRef(false);

  useFrame(({ pointer, clock }, dt) => {
    const { progress, inspect } = useExperience.getState();
    if (inspect) return; // OrbitControls owns the camera while inspecting
    const { times } = rig;
    let k = 0;
    while (k < times.length - 2 && progress > times[k + 1]) k++;
    const seg = Math.min(1, Math.max(0, (progress - times[k]) / Math.max(1e-6, times[k + 1] - times[k])));
    const u = Math.min(1, (k + seg) / (times.length - 1));
    rig.pos.getPoint(u, desiredPos);
    rig.tgt.getPoint(u, desiredTgt);
    // Handheld "breathing" + pointer parallax for a living, cinematic feel
    const t = clock.elapsedTime;
    desiredPos.x += Math.sin(t * 0.35) * 0.06 + pointer.x * 0.25;
    desiredPos.y += Math.sin(t * 0.5) * 0.04 + pointer.y * 0.12;

    if (!init.current) {
      camera.position.copy(desiredPos);
      look.current.copy(desiredTgt);
      init.current = true;
    }
    const a = 1 - Math.exp(-dt * 4.5);
    camera.position.lerp(desiredPos, a);
    look.current.lerp(desiredTgt, a);
    camera.lookAt(look.current);
    const fov = portrait ? 58 : 42;
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}

/* ----------------------------------------------------------------------- */
/* Atmosphere: background, fog, sky                                        */
/* ----------------------------------------------------------------------- */

export function AtmosphereDirector() {
  const scene = useThree((s) => s.scene);
  const fog = useMemo(() => new THREE.Fog("#f3c58c", 25, 240), []);
  const bg = useMemo(() => new THREE.Color("#f3c58c"), []);
  const a = useMemo(() => new THREE.Color(), []);
  const b = useMemo(() => new THREE.Color(), []);
  const skyFade = useRef(0);
  scene.fog = fog;
  scene.background = bg;
  useFrame(() => {
    const { i, j, t } = chapterBlend(useExperience.getState().progress);
    a.set(ATMOSPHERE[i].color);
    b.set(ATMOSPHERE[j].color);
    fog.color.copy(a).lerp(b, t);
    bg.copy(fog.color);
    fog.near = THREE.MathUtils.lerp(ATMOSPHERE[i].near, ATMOSPHERE[j].near, t);
    fog.far = THREE.MathUtils.lerp(ATMOSPHERE[i].far, ATMOSPHERE[j].far, t);
    skyFade.current = i < 1 ? 0 : i === 1 ? t : 1;
  });
  return <SkyDome fade={skyFade} />;
}

/* ----------------------------------------------------------------------- */
/* Lighting                                                                */
/* ----------------------------------------------------------------------- */

type V3 = [number, number, number];
interface LightPreset {
  anchor: V3;
  sunOffset: V3;
  sun: [string, number];
  hemi: [string, string, number];
  spot: [V3, string, number];
  rim: [V3, string, number];
}
const W = (k: keyof typeof STATIONS): V3 => [STATIONS[k][0], 0, STATIONS[k][2]];
const BACKLIT: V3 = [-26, 20, -38];
const KEY: V3 = [8, 14, 10];

/** One light rig for the whole film — fixed light count = zero shader recompiles. */
const LIGHTS: LightPreset[] = [
  { anchor: W("orchard"), sunOffset: BACKLIT, sun: ["#ffcf8a", 3.4], hemi: ["#ffe2b5", "#3c5a1e", 1.0], spot: [[0, 8, 0], "#ffffff", 0], rim: [[0, 2, 0], "#ffffff", 0] },
  { anchor: W("orchard"), sunOffset: BACKLIT, sun: ["#ffc77a", 3.0], hemi: ["#ffdcae", "#3c5a1e", 0.95], spot: [[0, 8, 0], "#ffffff", 0], rim: [[0, 2, 0], "#ffffff", 0] },
  { anchor: W("washing"), sunOffset: KEY, sun: ["#d8ecff", 1.6], hemi: ["#a6d8e0", "#1b2a2c", 0.7], spot: [[0, 7, 3], "#ffffff", 90], rim: [[-4, 2.5, -3], "#7fe7ff", 18] },
  { anchor: W("cutting"), sunOffset: KEY, sun: ["#ffd7a8", 1.1], hemi: ["#ffcf99", "#2a170c", 0.45], spot: [[2, 6, 3], "#ffe0b0", 130], rim: [[-3, 2, -2], "#ff9a3c", 16] },
  { anchor: [0, 2.5, -100], sunOffset: KEY, sun: ["#ff9a5a", 0.8], hemi: ["#ff8a4a", "#200800", 0.4], spot: [[0, 7, 1], "#ffd08a", 170], rim: [[-4, 1, -3], "#ff3b1f", 45] },
  { anchor: W("oil"), sunOffset: KEY, sun: ["#ffb45c", 0.9], hemi: ["#ffb36b", "#1a0d03", 0.4], spot: [[1.5, 6, 2], "#ffe1a6", 150], rim: [[-3, 2.5, -2], "#ff8a1f", 30] },
  { anchor: W("creation"), sunOffset: KEY, sun: ["#ffb45c", 0.9], hemi: ["#ffa65c", "#1a0a03", 0.4], spot: [[0, 6.5, 1.5], "#ffe1a6", 160], rim: [[-3, 2.5, -2.5], "#ff6a1f", 30] },
  { anchor: W("jars"), sunOffset: KEY, sun: ["#fff0d6", 1.2], hemi: ["#ffe6c4", "#140d08", 0.45], spot: [[0, 7, 4], "#fff3dc", 170], rim: [[-5, 2, -3], "#ffb347", 25] },
  { anchor: W("showcase"), sunOffset: KEY, sun: ["#ffd9a0", 0.25], hemi: ["#ffcf99", "#0b0705", 0.18], spot: [[0, 7.5, 1.5], "#ffe2b0", 280], rim: [[-3, 3, -3], "#ffb347", 35] },
  { anchor: W("showcase"), sunOffset: KEY, sun: ["#ffd9a0", 0.3], hemi: ["#ffcf99", "#0b0705", 0.22], spot: [[0, 7.5, 1.5], "#ffe2b0", 280], rim: [[-3, 3, -3], "#ffb347", 35] },
  { anchor: [0, 8, -250], sunOffset: KEY, sun: ["#ffb347", 0.4], hemi: ["#ff9a5a", "#100400", 0.35], spot: [[0, 7, 0], "#ffffff", 0], rim: [[0, 0, 4], "#ff7a1a", 25] },
  { anchor: [0, 11, -300], sunOffset: [0, 10, 20], sun: ["#ffc070", 1.6], hemi: ["#ffd29a", "#2a1205", 0.8], spot: [[0, 7, 0], "#ffffff", 0], rim: [[0, 0, 6], "#ffb347", 20] },
];

export function LightRig({ shadowMap = 2048 }: { shadowMap?: number }) {
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const spot = useRef<THREE.SpotLight>(null);
  const rim = useRef<THREE.PointLight>(null);
  const v = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), c1: new THREE.Color(), c2: new THREE.Color() }), []);

  const mixV = (out: THREE.Vector3, pa: V3, pb: V3, t: number) => out.set(...pa).lerp(v.b.set(...pb), t);
  const mixC = (out: THREE.Color, ca: string, cb: string, t: number) => out.set(ca).lerp(v.c2.set(cb), t);

  useFrame(() => {
    const { i, j, t } = chapterBlend(useExperience.getState().progress);
    const A = LIGHTS[i];
    const B = LIGHTS[j];
    const anchor = mixV(new THREE.Vector3(), A.anchor, B.anchor, t);
    const lerp = THREE.MathUtils.lerp;
    if (sun.current) {
      mixV(v.a, A.sunOffset, B.sunOffset, t);
      sun.current.position.copy(anchor).add(v.a);
      sun.current.target.position.copy(anchor);
      sun.current.target.updateMatrixWorld();
      mixC(sun.current.color, A.sun[0], B.sun[0], t);
      sun.current.intensity = lerp(A.sun[1], B.sun[1], t);
    }
    if (hemi.current) {
      mixC(hemi.current.color, A.hemi[0], B.hemi[0], t);
      mixC(hemi.current.groundColor, A.hemi[1], B.hemi[1], t);
      hemi.current.intensity = lerp(A.hemi[2], B.hemi[2], t);
    }
    if (spot.current) {
      const pa = new THREE.Vector3(...A.spot[0]).add(new THREE.Vector3(...A.anchor));
      const pb = new THREE.Vector3(...B.spot[0]).add(new THREE.Vector3(...B.anchor));
      spot.current.position.copy(pa.lerp(pb, t));
      spot.current.target.position.copy(anchor).add(v.a.set(0, 1.5, 0));
      spot.current.target.updateMatrixWorld();
      mixC(spot.current.color, A.spot[1], B.spot[1], t);
      spot.current.intensity = lerp(A.spot[2], B.spot[2], t);
    }
    if (rim.current) {
      const pa = new THREE.Vector3(...A.rim[0]).add(new THREE.Vector3(...A.anchor));
      const pb = new THREE.Vector3(...B.rim[0]).add(new THREE.Vector3(...B.anchor));
      rim.current.position.copy(pa.lerp(pb, t));
      mixC(rim.current.color, A.rim[1], B.rim[1], t);
      rim.current.intensity = lerp(A.rim[2], B.rim[2], t);
    }
  });

  return (
    <>
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize={[shadowMap, shadowMap]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={1}
        shadow-camera-far={120}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <hemisphereLight ref={hemi} />
      <spotLight ref={spot} angle={0.5} penumbra={0.7} distance={30} decay={2} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0002} />
      <pointLight ref={rim} distance={20} decay={2} />
    </>
  );
}

/** Drives the global shader clock (wind, cloth). */
export function WorldClock() {
  useFrame(({ clock }) => {
    WORLD_UNIFORMS.uTime.value = clock.elapsedTime;
    // Wind picks up a little as the user scrolls through the orchard
    WORLD_UNIFORMS.uWind.value = 1 + Math.min(1, useExperience.getState().progress * 8) * 0.8;
  });
  return null;
}
