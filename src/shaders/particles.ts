import { NOISE, SOFT_POINT_FRAG } from "./common";

/**
 * Spice galaxy: thousands of powder/seed particles orbiting on a curl-like
 * vortex. `uProgress` drives the choreography (gather → swirl → explode),
 * `uTime` keeps it alive even when scrolling stops.
 */
export const spiceSwirl = {
  vertex: /* glsl */ `
    ${NOISE}
    uniform float uTime;
    uniform float uProgress;
    uniform float uExplode;
    uniform float uSize;
    uniform float uPixelRatio;
    uniform float uOpacity;
    attribute vec4 aRandom;
    attribute vec3 aColor;
    varying vec3 vColor;
    varying float vAlpha;
    void main(){
      float r = mix(0.4, 4.2, aRandom.x);
      float angle = aRandom.y * 6.2831 + uTime * (0.18 + 0.5 / (r + 0.5)) + uProgress * 6.0;
      float h = (aRandom.z - 0.5) * 3.0 * (1.0 - 0.6 * uProgress) + sin(angle * 2.0 + aRandom.w * 6.0) * 0.25;
      vec3 p = vec3(cos(angle) * r, h, sin(angle) * r);
      // organic turbulence
      p.x += snoise(vec2(p.y * 0.6, uTime * 0.25 + aRandom.w * 9.0)) * 0.35;
      p.z += snoise(vec2(p.x * 0.6, uTime * 0.25 + aRandom.x * 9.0)) * 0.35;
      // artistic explosion outward along a jittered radial direction
      vec3 dir = normalize(p + vec3(aRandom.w - 0.5, aRandom.z - 0.3, aRandom.x - 0.5));
      p += dir * uExplode * (2.0 + aRandom.w * 6.0);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = uSize * (0.35 + aRandom.w) * uPixelRatio * (12.0 / -mv.z);
      vColor = aColor;
      vAlpha = uOpacity * (0.55 + 0.45 * aRandom.z) * (1.0 - uExplode * 0.6);
    }
  `,
  fragment: SOFT_POINT_FRAG,
};

/** Floating pollen / dust motes drifting through sunbeams. */
export const pollen = {
  vertex: /* glsl */ `
    uniform float uTime;
    uniform float uPixelRatio;
    uniform vec3 uArea;
    attribute vec4 aRandom;
    varying vec3 vColor;
    varying float vAlpha;
    void main(){
      vec3 p = (aRandom.xyz - 0.5) * uArea;
      p.y = mod(p.y + uArea.y * 0.5 + uTime * (0.05 + aRandom.w * 0.12), uArea.y);
      p.x += sin(uTime * 0.4 + aRandom.w * 20.0) * 0.6;
      p.z += cos(uTime * 0.3 + aRandom.x * 20.0) * 0.6;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = (2.0 + aRandom.w * 4.0) * uPixelRatio * (8.0 / -mv.z);
      vColor = vec3(1.0, 0.88, 0.55);
      vAlpha = 0.5 + 0.5 * sin(uTime * 2.0 + aRandom.w * 30.0);
    }
  `,
  fragment: SOFT_POINT_FRAG,
};

/**
 * Looping ballistic splash/droplet particles. Each particle respawns at an
 * emitter point with a random velocity; position is computed analytically.
 */
export const splash = {
  vertex: /* glsl */ `
    uniform float uTime;
    uniform float uPixelRatio;
    uniform float uIntensity;
    uniform vec3 uColor;
    uniform float uSize;
    attribute vec4 aRandom;
    attribute vec3 aOrigin;
    varying vec3 vColor;
    varying float vAlpha;
    void main(){
      float life = 0.9 + aRandom.w * 0.6;
      float t = mod(uTime + aRandom.w * 10.0, life);
      float a = aRandom.x * 6.2831;
      vec3 v = vec3(cos(a) * (0.6 + aRandom.y * 1.6), 1.6 + aRandom.z * 2.6, sin(a) * (0.6 + aRandom.y * 1.6));
      vec3 p = aOrigin + v * t + vec3(0.0, -4.9, 0.0) * t * t;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = uSize * (0.5 + aRandom.y) * uPixelRatio * (10.0 / -mv.z);
      vColor = uColor;
      vAlpha = uIntensity * (1.0 - t / life);
    }
  `,
  fragment: SOFT_POINT_FRAG,
};
