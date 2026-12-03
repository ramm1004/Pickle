"use client";
import { useEffect, useMemo, type DependencyList } from "react";
import * as THREE from "three";

/**
 * Creates a ShaderMaterial that keeps the *exact* uniform objects passed in.
 * (Declaring `<shaderMaterial uniforms={...}/>` in JSX makes R3F copy each
 * uniform, which breaks per-frame updates done through our references.)
 */
export function useShader(params: THREE.ShaderMaterialParameters, deps: DependencyList) {
  const material = useMemo(() => new THREE.ShaderMaterial(params), deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => material.dispose(), [material]);
  return material;
}
