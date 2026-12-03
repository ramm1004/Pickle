"use client";
import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { jarProfile } from "./geometries";
import { mats } from "./materials";
import { clothTexture, labelTexture, pickleTexture } from "@/lib/textures";
import { withWind } from "@/lib/wind";
import { useExperience } from "@/lib/store";

export interface JarState {
  /** 0..1 pickle fill level */
  fill: number;
  /** 0..1 label wrap reveal (from the front, outward) */
  label: number;
  /** 0..1 lid placement (0 = floating above, 1 = sealed) */
  lid: number;
}

interface JarProps {
  state?: RefObject<JarState>;
  fill?: number;
  label?: number;
  lid?: number;
  /** Traditional printed cloth cap tied over the lid. */
  cap?: boolean;
  capColor?: string;
  castShadow?: boolean;
}

/**
 * Premium glass pickle jar: physically-based transmissive glass, visible pickle
 * mass with an oil layer, an animatable wrap-around label and a gold lid.
 */
export function Jar({ state, fill = 1, label = 1, lid = 1, cap = false, capColor = "#ffffff", castShadow = true }: JarProps) {
  const quality = useExperience((s) => s.quality);
  const contents = useRef<THREE.Mesh>(null);
  const oilTop = useRef<THREE.Mesh>(null);
  const lidGroup = useRef<THREE.Group>(null);

  const glassGeo = useMemo(() => new THREE.LatheGeometry(jarProfile(), 64), []);
  const glass = useMemo(
    () =>
      quality === "high"
        ? new THREE.MeshPhysicalMaterial({
            color: "#f4fff4",
            roughness: 0.04,
            transmission: 1,
            thickness: 0.35,
            ior: 1.5,
            clearcoat: 1,
            clearcoatRoughness: 0.03,
            specularIntensity: 1,
            envMapIntensity: 1.4,
            side: THREE.DoubleSide,
          })
        : new THREE.MeshPhysicalMaterial({
            color: "#ffffff",
            roughness: 0.05,
            transparent: true,
            opacity: 0.22,
            clearcoat: 1,
            envMapIntensity: 1.6,
            depthWrite: false,
          }),
    [quality],
  );

  const contentsMat = useMemo(() => {
    const t = pickleTexture().clone();
    t.needsUpdate = true;
    t.repeat.set(3, 1.6);
    return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 });
  }, []);

  // Label uses a shared program; the reveal uniform is per jar instance.
  const labelUniform = useMemo(() => ({ value: label }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const labelMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: labelTexture(), roughness: 0.55, side: THREE.FrontSide });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uReveal = labelUniform;
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uReveal;")
        .replace("#include <map_fragment>", "if (abs(vMapUv.x - 0.5) > uReveal * 0.5) discard;\n#include <map_fragment>");
    };
    m.customProgramCacheKey = () => "jar-label";
    return m;
  }, [labelUniform]);

  const capMat = useMemo(() => {
    const m = withWind(new THREE.MeshStandardMaterial({ map: clothTexture(), color: capColor, roughness: 0.9, side: THREE.DoubleSide }), 0.05, 0.25, true);
    return m;
  }, [capColor]);

  useFrame(() => {
    const s = state?.current;
    const f = s ? s.fill : fill;
    const l = s ? s.label : label;
    const d = s ? s.lid : lid;
    if (contents.current && oilTop.current) {
      const h = Math.max(0.001, f * 1.1);
      contents.current.visible = oilTop.current.visible = f > 0.005;
      contents.current.scale.y = h;
      contents.current.position.y = 0.07 + h / 2;
      oilTop.current.position.y = 0.07 + h + 0.005;
    }
    labelUniform.value = l;
    if (lidGroup.current) {
      lidGroup.current.position.y = 1.42 + (1 - d) * 1.6;
      lidGroup.current.rotation.y = (1 - d) * 4;
      lidGroup.current.visible = d > 0.001;
    }
  });

  return (
    <group>
      <mesh geometry={glassGeo} material={glass} castShadow={castShadow} renderOrder={2} />
      <mesh ref={contents} material={contentsMat} castShadow={false}>
        <cylinderGeometry args={[0.575, 0.56, 1, 48]} />
      </mesh>
      <mesh ref={oilTop} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.575, 48]} />
        <meshPhysicalMaterial color="#c9750f" roughness={0.08} clearcoat={1} transparent opacity={0.9} />
      </mesh>
      <mesh position-y={0.62} rotation-y={Math.PI} material={labelMat}>
        <cylinderGeometry args={[0.634, 0.634, 0.66, 64, 1, true]} />
      </mesh>
      <group ref={lidGroup}>
        <mesh material={mats.gold()} castShadow={castShadow} position-y={0.05}>
          <cylinderGeometry args={[0.5, 0.5, 0.14, 48]} />
        </mesh>
        {cap && (
          <>
            <mesh material={capMat} position-y={-0.02} scale={[1, 0.55, 1]}>
              <sphereGeometry args={[0.66, 40, 14, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            </mesh>
            <mesh material={mats.gold()} position-y={-0.09} rotation-x={Math.PI / 2}>
              <torusGeometry args={[0.5, 0.018, 8, 48]} />
            </mesh>
          </>
        )}
      </group>
    </group>
  );
}
