"use client";
import { useGLTF } from "@react-three/drei";

/**
 * Loads a Draco-compressed GLB using the locally hosted decoder (copied to
 * /public/draco on install). Use it to swap any procedural asset (workers,
 * jar, trees) for an artist-authored model:
 *
 *   const { scene } = useDracoGLTF("/models/jar.glb");
 *
 * Compress models with: npx @gltf-transform/cli optimize in.glb out.glb --compress draco --texture-compress webp
 */
export const DRACO_PATH = "/draco/";
export function useDracoGLTF(url: string) {
  return useGLTF(url, DRACO_PATH);
}
useDracoGLTF.preload = (url: string) => useGLTF.preload(url, DRACO_PATH);
