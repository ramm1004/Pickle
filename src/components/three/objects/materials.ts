import * as THREE from "three";
import { withWind } from "@/lib/wind";
import { clothTexture, weaveTexture } from "@/lib/textures";

/**
 * Shared PBR materials. Re-using material instances means each shader program
 * compiles exactly once and is shared across every station.
 */
const cache = new Map<string, THREE.Material>();
function memo<T extends THREE.Material>(key: string, make: () => T): T {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as T;
}

export const mats = {
  mango: () =>
    memo("mango", () =>
      new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.35, sheen: 0.4, sheenColor: new THREE.Color("#ffe9a8") }),
    ),
  /** Freshly washed: high clearcoat for the wet specular look. */
  mangoWet: () =>
    memo("mangoWet", () =>
      new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, specularIntensity: 1 }),
    ),
  piece: () =>
    memo("piece", () =>
      new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.15, transmission: 0, sheen: 0.3 }),
    ),
  canopy: () =>
    memo("canopy", () => withWind(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), 0.025, 3)),
  foliage: () =>
    memo("foliage", () =>
      withWind(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.55, side: THREE.DoubleSide }), 0.012, 3, false, true),
    ),
  trunk: () => memo("trunk", () => new THREE.MeshStandardMaterial({ color: "#4a3222", roughness: 0.95 })),
  grassBlade: () =>
    memo("grassBlade", () => withWind(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.8, side: THREE.DoubleSide }), 0.35, 0)),
  brass: () => memo("brass", () => new THREE.MeshStandardMaterial({ color: "#c9952e", metalness: 1, roughness: 0.22 })),
  copper: () => memo("copper", () => new THREE.MeshStandardMaterial({ color: "#b8643a", metalness: 1, roughness: 0.28 })),
  gold: () => memo("gold", () => new THREE.MeshStandardMaterial({ color: "#e0b04f", metalness: 1, roughness: 0.15 })),
  steel: () => memo("steel", () => new THREE.MeshStandardMaterial({ color: "#c9ced3", metalness: 1, roughness: 0.28 })),
  darkSteel: () => memo("darkSteel", () => new THREE.MeshStandardMaterial({ color: "#3a3f44", metalness: 0.9, roughness: 0.4 })),
  wood: () => memo("wood", () => new THREE.MeshStandardMaterial({ color: "#7a4a24", roughness: 0.65 })),
  darkWood: () => memo("darkWood", () => new THREE.MeshStandardMaterial({ color: "#3b2414", roughness: 0.55 })),
  marble: () => memo("marble", () => new THREE.MeshPhysicalMaterial({ color: "#1c1511", roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1 })),
  ivory: () => memo("ivory", () => new THREE.MeshStandardMaterial({ color: "#f4ead2", roughness: 0.5 })),
  ceramic: () => memo("ceramic", () => new THREE.MeshPhysicalMaterial({ color: "#efe2c4", roughness: 0.25, clearcoat: 0.8 })),
  weave: () => memo("weave", () => new THREE.MeshStandardMaterial({ map: weaveTexture(), roughness: 0.85, side: THREE.DoubleSide })),
  cloth: () => memo("cloth", () => withWind(new THREE.MeshStandardMaterial({ map: clothTexture(), roughness: 0.9, side: THREE.DoubleSide }), 0.06, 0)),
  skin: () => memo("skin", () => new THREE.MeshStandardMaterial({ color: "#8d5a3b", roughness: 0.6 })),
  chilliPowder: () => memo("chilliPowder", () => new THREE.MeshStandardMaterial({ color: "#b3220f", roughness: 1 })),
  turmeric: () => memo("turmeric", () => new THREE.MeshStandardMaterial({ color: "#e8a90c", roughness: 1 })),
  mustard: () => memo("mustard", () => new THREE.MeshStandardMaterial({ color: "#2a1608", roughness: 0.35 })),
  fenugreek: () => memo("fenugreek", () => new THREE.MeshStandardMaterial({ color: "#c08a2a", roughness: 0.6 })),
  salt: () => memo("salt", () => new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.05, transmission: 0.6, thickness: 0.1 })),
  driedChilli: () => memo("driedChilli", () => new THREE.MeshPhysicalMaterial({ color: "#8e0f0f", roughness: 0.35, clearcoat: 0.8 })),
  leaf: () => memo("leaf", () => new THREE.MeshStandardMaterial({ color: "#2f6b1f", roughness: 0.6, side: THREE.DoubleSide })),
};

/** Cloth material in a custom colour (workers' garments). */
export const fabric = (hex: string, wind = 0.12, top = 0.5) =>
  memo(`fabric-${hex}-${wind}-${top}`, () =>
    withWind(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.85, side: THREE.DoubleSide }), wind, top, true),
  );
