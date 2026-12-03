import { NOISE } from "./common";

/**
 * Stylised-physical water surface: animated normals from layered noise,
 * Fresnel blend between deep colour and an environment tint, sun glints and
 * screen-space-ish refraction tint. Cheap enough for mobile.
 */
export const waterSurface = {
  vertex: /* glsl */ `
    uniform float uTime;
    varying vec2 vUv;
    varying vec3 vWorld;
    varying vec3 vNormalW;
    ${NOISE}
    void main(){
      vUv = uv;
      vec3 p = position;
      float w = snoise(p.xy * 1.6 + uTime * 0.8) * 0.03 + sin(p.x * 6.0 + uTime * 3.0) * 0.01;
      p.z += w;
      vec4 world = modelMatrix * vec4(p, 1.0);
      vWorld = world.xyz;
      vNormalW = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0));
      gl_Position = projectionMatrix * viewMatrix * world;
    }
  `,
  fragment: /* glsl */ `
    uniform float uTime;
    uniform vec3 uDeep;
    uniform vec3 uShallow;
    uniform vec3 uSky;
    varying vec2 vUv;
    varying vec3 vWorld;
    varying vec3 vNormalW;
    ${NOISE}
    void main(){
      vec2 q = vWorld.xz * 2.2;
      float e = 0.05;
      float h  = snoise(q + uTime * 0.6) + 0.5 * snoise(q * 2.3 - uTime * 0.9);
      float hx = snoise(q + vec2(e, 0.0) + uTime * 0.6) + 0.5 * snoise((q + vec2(e, 0.0)) * 2.3 - uTime * 0.9);
      float hz = snoise(q + vec2(0.0, e) + uTime * 0.6) + 0.5 * snoise((q + vec2(0.0, e)) * 2.3 - uTime * 0.9);
      vec3 n = normalize(vec3(-(hx - h) * 0.35, 1.0, -(hz - h) * 0.35));
      vec3 v = normalize(cameraPosition - vWorld);
      float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
      vec3 base = mix(uShallow, uDeep, smoothstep(-0.6, 1.0, h));
      vec3 col = mix(base, uSky, fres * 0.85);
      vec3 l = normalize(vec3(0.4, 1.0, 0.3));
      float spec = pow(max(dot(reflect(-l, n), v), 0.0), 90.0);
      col += vec3(1.0, 0.95, 0.85) * spec * 2.2;
      // caustic sparkle
      col += vec3(0.6, 0.9, 1.0) * pow(max(snoise(q * 4.0 + uTime * 1.5), 0.0), 6.0) * 0.6;
      gl_FragColor = vec4(col, 0.82 + fres * 0.18);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

/**
 * Pouring stream (water or oil). A thin tube whose surface scrolls noise along
 * its length; Fresnel rim + specular streaks sell the liquid look.
 */
export const stream = {
  vertex: /* glsl */ `
    uniform float uTime;
    uniform float uSpeed;
    varying vec2 vUv;
    varying vec3 vNormalV;
    varying vec3 vViewPos;
    ${NOISE}
    void main(){
      vUv = uv;
      vec3 p = position;
      float wob = snoise(vec2(uv.y * 8.0 - uTime * uSpeed, uv.x * 3.0)) * 0.12;
      p.xz *= 1.0 + wob * (0.3 + uv.y * 0.0);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vViewPos = -mv.xyz;
      vNormalV = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragment: /* glsl */ `
    uniform float uTime;
    uniform float uSpeed;
    uniform vec3 uColor;
    uniform vec3 uHighlight;
    uniform float uOpacity;
    uniform float uFlow;
    varying vec2 vUv;
    varying vec3 vNormalV;
    varying vec3 vViewPos;
    ${NOISE}
    void main(){
      // uFlow < 1 hides the tail so the stream can "start pouring"
      if (1.0 - vUv.y > uFlow) discard;
      vec3 v = normalize(vViewPos);
      float fres = pow(1.0 - abs(dot(normalize(vNormalV), v)), 2.0);
      float streaks = snoise(vec2(vUv.x * 18.0, vUv.y * 4.0 + uTime * uSpeed * 1.5));
      vec3 col = mix(uColor, uHighlight, smoothstep(0.3, 0.9, streaks) * 0.7 + fres * 0.6);
      gl_FragColor = vec4(col, uOpacity * (0.35 + fres * 0.55 + smoothstep(0.5, 0.95, streaks) * 0.2));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

/** Glossy viscous oil/masala surface with slow ripples and a rich specular. */
export const oilSurface = {
  vertex: /* glsl */ `
    uniform float uTime;
    varying vec3 vWorld;
    varying vec2 vUv;
    void main(){
      vUv = uv;
      vec4 w = modelMatrix * vec4(position, 1.0);
      vWorld = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }
  `,
  fragment: /* glsl */ `
    uniform float uTime;
    uniform float uMix;
    uniform float uSwirl;
    uniform vec3 uCenter;
    uniform vec3 uOil;
    uniform vec3 uMasala;
    varying vec3 vWorld;
    varying vec2 vUv;
    ${NOISE}
    void main(){
      vec2 d = vWorld.xz - uCenter.xz;
      float r = length(d);
      float a = atan(d.y, d.x) + uSwirl * (1.6 - r) * 2.0;
      vec2 q = vec2(cos(a), sin(a)) * r * 3.0;
      float n = snoise(q + uTime * 0.15) * 0.5 + 0.5;
      float rip = sin(r * 26.0 - uTime * 2.5) * exp(-r * 2.2) * 0.5;
      vec3 nrm = normalize(vec3(dFdx(n + rip) * -4.0, 1.0, dFdy(n + rip) * -4.0));
      vec3 v = normalize(cameraPosition - vWorld);
      vec3 l = normalize(vec3(-0.3, 1.0, 0.4));
      float spec = pow(max(dot(reflect(-l, nrm), v), 0.0), 120.0);
      float fres = pow(1.0 - max(dot(nrm, v), 0.0), 4.0);
      vec3 masala = mix(uMasala, uMasala * 0.55, smoothstep(0.35, 0.75, n));
      vec3 col = mix(uOil, masala, uMix * smoothstep(0.15, 0.6, n + uMix * 0.6));
      col += vec3(1.0, 0.85, 0.5) * spec * 0.9 + fres * vec3(1.0, 0.7, 0.3) * 0.3;
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

/** Fake volumetric god-ray cone (additive). */
export const godRay = {
  vertex: /* glsl */ `
    varying vec2 vUv;
    varying vec3 vNormalV;
    varying vec3 vViewPos;
    void main(){
      vUv = uv;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vViewPos = -mv.xyz;
      vNormalV = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragment: /* glsl */ `
    uniform vec3 uColor;
    uniform float uOpacity;
    uniform float uTime;
    varying vec2 vUv;
    varying vec3 vNormalV;
    varying vec3 vViewPos;
    ${NOISE}
    void main(){
      float facing = abs(dot(normalize(vNormalV), normalize(vViewPos)));
      float edge = pow(facing, 2.5);
      float fall = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
      float dust = 0.75 + 0.25 * snoise(vec2(vUv.x * 12.0, vUv.y * 3.0 - uTime * 0.2));
      gl_FragColor = vec4(uColor, uOpacity * edge * fall * dust);
    }
  `,
};

/** Growing ornamental root lines: fragments past the growth front are discarded. */
export const rootLines = {
  vertex: /* glsl */ `
    attribute float aDist;
    varying float vDist;
    void main(){
      vDist = aDist;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragment: /* glsl */ `
    uniform float uGrow;
    uniform vec3 uColor;
    uniform float uTime;
    varying float vDist;
    void main(){
      if (vDist > uGrow) discard;
      float tip = smoothstep(uGrow - 0.06, uGrow, vDist);
      float shimmer = 0.85 + 0.15 * sin(vDist * 40.0 - uTime * 3.0);
      gl_FragColor = vec4(uColor * shimmer + tip * vec3(1.0, 0.9, 0.6) * 2.0, 0.9);
    }
  `,
};
