import * as THREE from "three";

/** Shared uniforms ticked once per frame by <WorldClock/>. */
export const WORLD_UNIFORMS = {
  uTime: { value: 0 },
  uWind: { value: 1 },
};

/**
 * Injects a GPU wind-sway deformation into any built-in material. Works for
 * both instanced and regular meshes; displacement grows with height above
 * `base` so trunks stay planted while canopies and grass move. With `invert`
 * it grows *below* `base` instead — used for cloth hems that flutter.
 * `worldHeight` measures height in world space (for small instanced cards
 * such as leaves, whose local y is meaningless).
 */
export function withWind<T extends THREE.Material>(material: T, strength = 0.15, base = 0, invert = false, worldHeight = false): T {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = WORLD_UNIFORMS.uTime;
    shader.uniforms.uWind = WORLD_UNIFORMS.uWind;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nuniform float uTime;\nuniform float uWind;`)
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec4 wPos = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
        #else
          vec4 wPos = modelMatrix * vec4(transformed, 1.0);
        #endif
        float hy = ${worldHeight ? "wPos.y" : "transformed.y"};
        float h = max(0.0, ${invert ? `${base.toFixed(3)} - hy` : `hy - ${base.toFixed(3)}`});
        float gust = sin(uTime * 0.7 + wPos.x * 0.05) * 0.5 + 0.5;
        float sway = (sin(uTime * 1.6 + wPos.x * 0.21 + wPos.z * 0.17) + 0.4 * sin(uTime * 3.7 + wPos.y * 1.3))
                     * ${strength.toFixed(3)} * uWind * (0.6 + gust) * h;
        transformed.x += sway;
        transformed.z += sway * 0.55;`,
      );
  };
  material.customProgramCacheKey = () => `wind-${strength}-${base}-${invert}-${worldHeight}`;
  return material;
}
