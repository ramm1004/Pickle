"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor, Preload } from "@react-three/drei";
import { Bloom, EffectComposer, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { useExperience } from "@/lib/store";
import { tileTexture } from "@/lib/textures";
import { AtmosphereDirector, CameraRig, LightRig, WorldClock } from "./Director";
import { Orchard } from "../three/scenes/Orchard";
import { Washing } from "../three/scenes/Washing";
import { Cutting } from "../three/scenes/Cutting";
import { Spices } from "../three/scenes/Spices";
import { Oil } from "../three/scenes/Oil";
import { Creation } from "../three/scenes/Creation";
import { Jars } from "../three/scenes/Jars";
import { Showcase } from "../three/scenes/Showcase";
import { Stories } from "../three/scenes/Stories";
import { Finale } from "../three/scenes/Finale";

/**
 * The single persistent WebGL canvas. Every chapter lives in one world along
 * a -Z "production line"; the camera rig flies between stations as the user
 * scrolls. Loaded lazily (client-only) so the SEO-friendly HTML renders first.
 */
export default function Experience() {
  const quality = useExperience((s) => s.quality);
  const setQuality = useExperience((s) => s.setQuality);
  const inspect = useExperience((s) => s.inspect);
  const hi = quality === "high";
  const [dpr, setDpr] = useState(1.5);

  return (
    <div className={`fixed inset-0 z-0 ${inspect ? "pointer-events-auto cursor-grab active:cursor-grabbing" : "pointer-events-none"}`} aria-hidden>
      <Canvas
        shadows="percentage"
        dpr={dpr}
        camera={{ position: [0, 3.2, 52], fov: 42, near: 0.1, far: 1200 }}
        gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
        onCreated={(state) => {
          state.gl.toneMapping = THREE.ACESFilmicToneMapping;
          state.gl.toneMappingExposure = 1.05;
          if (process.env.NODE_ENV !== "production") (window as unknown as { __r3f: unknown }).__r3f = state;
        }}
        eventSource={typeof document !== "undefined" ? document.body : undefined}
        eventPrefix="client"
      >
        <PerformanceMonitor
          onIncline={() => setDpr(hi ? 1.75 : 1.25)}
          onDecline={() => {
            setDpr(1);
            setQuality("low");
          }}
          flipflops={3}
          onFallback={() => setQuality("low")}
        />
        <WorldClock />
        <CameraRig />
        <AtmosphereDirector />
        <LightRig shadowMap={hi ? 2048 : 1024} />
        {/* Studio light-box for reflections: warm key, side strips and a floor bounce
            so brass, copper and glass always have something to mirror. */}
        <Environment resolution={256} frames={1}>
          <color attach="background" args={["#1a0e06"]} />
          <Lightformer form="rect" intensity={3} color="#ffe2b0" position={[0, 5, -9]} scale={[12, 5, 1]} />
          <Lightformer form="rect" intensity={2.4} color="#ffb347" position={[-8, 1, 0]} rotation-y={Math.PI / 2} scale={[14, 3, 1]} />
          <Lightformer form="rect" intensity={1.8} color="#fff8e1" position={[8, 2, 0]} rotation-y={-Math.PI / 2} scale={[14, 4, 1]} />
          <Lightformer form="rect" intensity={1.6} color="#ffcf80" position={[0, 2, 9]} rotation-y={Math.PI} scale={[12, 3, 1]} />
          <Lightformer form="rect" intensity={0.9} color="#c8641e" position={[0, -4, 0]} rotation-x={-Math.PI / 2} scale={[20, 20, 1]} />
          <Lightformer form="ring" intensity={5} color="#ffffff" position={[0, 9, 0]} rotation-x={Math.PI / 2} scale={3} />
        </Environment>
        <WorkshopFloor />
        <Suspense fallback={null}>
          <Orchard />
          <Washing />
          <Cutting />
          <Spices />
          <Oil />
          <Creation />
          <Jars />
          <Showcase />
          <Stories />
          <Finale />
          <Preload all />
          <ReadySignal />
        </Suspense>
        {hi ? (
          <EffectComposer multisampling={0} enableNormalPass={false}>
            <Bloom mipmapBlur intensity={0.75} luminanceThreshold={0.82} luminanceSmoothing={0.2} radius={0.7} />
            <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
            <Vignette offset={0.25} darkness={0.62} />
            <SMAA />
          </EffectComposer>
        ) : (
          <EffectComposer multisampling={0} enableNormalPass={false}>
            <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
            <Vignette offset={0.25} darkness={0.55} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}

/** Flags the experience as ready once a few frames have rendered (shaders compiled). */
function ReadySignal() {
  const frames = useRef(0);
  const setReady = useExperience((s) => s.setReady);
  useFrame(() => {
    frames.current++;
    if (frames.current === 4) setReady(true);
  });
  useEffect(() => () => setReady(false), [setReady]);
  return null;
}

/** Continuous artisan-workshop floor beneath every production station. */
function WorkshopFloor() {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, -0.004, -115]} receiveShadow>
      <planeGeometry args={[140, 170]} />
      <meshStandardMaterial map={tileTexture()} roughness={0.42} metalness={0.15} />
    </mesh>
  );
}
