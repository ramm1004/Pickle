import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { rng } from "@/lib/math";

/**
 * Procedural geometry factory. All geometries are generated once and shared
 * (instanced) across the experience, which keeps draw calls & memory low.
 */
const cache = new Map<string, THREE.BufferGeometry>();
const memo = (key: string, make: () => THREE.BufferGeometry) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key)!;
};

const c = (hex: string) => new THREE.Color(hex);

/**
 * Mango palettes. `raw` is the firm green pickling mango (Rajapuri/Totapuri)
 * used throughout the story; `ripe` is the golden fruit reserved for the
 * brand logo in the finale.
 */
const MANGO_PALETTES = {
  raw: { top: "#24480d", mid: "#3f7a1a", body: "#5f9a25", cheek: "#8fb83a" },
  ripe: { top: "#5c8a22", mid: "#c9c23a", body: "#f2b41c", cheek: "#e0561b" },
} as const;
export type MangoVariant = keyof typeof MANGO_PALETTES;

/** Anatomically-plausible mango: asymmetric shoulders, a curved beak and baked colouring. */
export const mangoGeometry = (segments = 36, variant: MangoVariant = "raw") =>
  memo(`mango-${segments}-${variant}`, () => {
    const g = new THREE.SphereGeometry(0.5, segments, Math.round(segments * 0.75));
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const pal = MANGO_PALETTES[variant];
    const top = c(pal.top);
    const mid = c(pal.mid);
    const body = c(pal.body);
    const cheek = c(pal.cheek);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const ny = y / 0.5;
      // Fuller "shoulder" on +x, beak curving toward -x at the bottom
      x *= 0.88;
      z *= 0.74;
      y *= 1.28;
      x += 0.09 * (1 - ny * ny) * (x > 0 ? 1 : 0.4);
      if (ny < -0.2) x -= 0.16 * Math.pow((-ny - 0.2) / 0.8, 2);
      pos.setXYZ(i, x, y, z);
      // Colour: darker stem end → body tone → lighter sun-kissed cheek
      const t = (ny + 1) / 2;
      tmp.copy(body).lerp(mid, THREE.MathUtils.smoothstep(t, 0.45, 0.8)).lerp(top, THREE.MathUtils.smoothstep(t, 0.8, 1));
      const cheekAmt = THREE.MathUtils.smoothstep(x, 0.05, 0.45) * THREE.MathUtils.smoothstep(t, 0.15, 0.7) * 0.75;
      tmp.lerp(cheek, cheekAmt);
      colors.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  });

/** A bite-sized pickle piece: pale flesh with a green skin face. */
export const pieceGeometry = () =>
  memo("piece", () => {
    const g = new RoundedBoxGeometry(0.2, 0.15, 0.16, 2, 0.035);
    const n = g.attributes.normal as THREE.BufferAttribute;
    const colors = new Float32Array(n.count * 3);
    const skin = c("#4d7a1c");
    const flesh = c("#f6d36b");
    const tmp = new THREE.Color();
    for (let i = 0; i < n.count; i++) {
      tmp.copy(flesh).lerp(skin, THREE.MathUtils.smoothstep(n.getY(i), 0.5, 0.9));
      colors.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return g;
  });

/** Dense mango-tree canopy built from noise-displaced blobs with baked AO. */
export const canopyGeometry = (detail: number) =>
  memo(`canopy-${detail}`, () => {
    const r = rng(7 + detail);
    const parts: THREE.BufferGeometry[] = [];
    const blobs = [
      [0, 0, 0, 2.6], [1.6, -0.4, 0.6, 1.8], [-1.5, -0.3, -0.5, 1.9],
      [0.3, 0.9, -1.2, 1.7], [-0.4, 0.6, 1.4, 1.7], [0.2, 1.5, 0.2, 1.5],
    ];
    const dark = c("#1f4a16");
    const light = c("#5f9a32");
    const tmp = new THREE.Color();
    for (const [bx, by, bz, br] of blobs) {
      const g = new THREE.IcosahedronGeometry(br, detail);
      const p = g.attributes.position as THREE.BufferAttribute;
      const colors = new Float32Array(p.count * 3);
      const seed = r() * 10;
      for (let i = 0; i < p.count; i++) {
        const v = new THREE.Vector3().fromBufferAttribute(p, i);
        const n = v.clone().normalize();
        // Low-frequency lobes + high-frequency "leaf clump" bumps
        const noise =
          Math.sin(n.x * 5 + seed) * Math.cos(n.y * 6 + seed) * Math.sin(n.z * 4.5 - seed) * 0.22 +
          Math.abs(Math.sin(n.x * 17 + seed) * Math.sin(n.y * 15) * Math.sin(n.z * 16 - seed)) * 0.16 +
          Math.sin(n.x * 31 + n.z * 29) * 0.025;
        v.multiplyScalar(1 + noise);
        v.y *= 0.78;
        p.setXYZ(i, v.x + bx, v.y + by, v.z + bz);
        // Lighter on top, darker underneath and in crevices
        const ao = THREE.MathUtils.clamp(0.3 + n.y * 0.45 + noise * 1.6, 0, 1);
        tmp.copy(dark).lerp(light, ao);
        colors.set([tmp.r, tmp.g, tmp.b], i * 3);
      }
      g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      parts.push(g);
    }
    // Weld duplicated vertices so normals are smooth (soft foliage, not facets)
    const merged = mergeVertices(mergeGeometries(parts.map((g) => { g.deleteAttribute("uv"); g.deleteAttribute("normal"); return g; }))!, 1e-4);
    merged.computeVertexNormals();
    merged.translate(0, 4.6, 0);
    return merged;
  });

/** Twisted, tapering trunk with a few main limbs. */
export const trunkGeometry = () =>
  memo("trunk", () => {
    const trunk = new THREE.CylinderGeometry(0.22, 0.42, 4.2, 8, 4);
    trunk.translate(0, 2.1, 0);
    const limbA = new THREE.CylinderGeometry(0.1, 0.18, 2.2, 6);
    limbA.rotateZ(0.7);
    limbA.translate(0.7, 3.6, 0);
    const limbB = new THREE.CylinderGeometry(0.1, 0.18, 2, 6);
    limbB.rotateZ(-0.6);
    limbB.rotateY(1.2);
    limbB.translate(-0.4, 3.5, 0.5);
    const merged = mergeGeometries([trunk, limbA, limbB].map((g) => g.toNonIndexed()))!;
    merged.computeVertexNormals();
    return merged;
  });

/** Minimal bird: body + two wings whose tips flap in the vertex shader. */
export const birdGeometry = () =>
  memo("bird", () => {
    const g = new THREE.BufferGeometry();
    // prettier-ignore
    const v = new Float32Array([
      0, 0, 0.35,  0, 0, -0.35,  -0.9, 0, -0.05,
      0, 0, -0.35,  0, 0, 0.35,  0.9, 0, -0.05,
    ]);
    g.setAttribute("position", new THREE.BufferAttribute(v, 3));
    g.computeVertexNormals();
    return g;
  });

/** Lathe profile for a classic glass pickle jar with a neck and lip. */
export const jarProfile = () => {
  const pts: THREE.Vector2[] = [];
  const add = (x: number, y: number) => pts.push(new THREE.Vector2(x, y));
  add(0.001, 0);
  add(0.52, 0);
  add(0.6, 0.06);
  add(0.62, 0.2);
  add(0.62, 1.05);
  add(0.58, 1.18);
  add(0.46, 1.26);
  add(0.45, 1.36);
  add(0.47, 1.38);
  add(0.47, 1.42);
  return pts;
};

/** Elongated, slightly folded mango leaf (used as instanced foliage cards). */
export const leafGeometry = () =>
  memo("leaf", () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.09, 0.22, 0, 0.5);
    s.quadraticCurveTo(-0.09, 0.22, 0, 0);
    const g = new THREE.ShapeGeometry(s, 6);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * 0.6 + Math.pow(p.getY(i), 2) * 0.25);
    g.computeVertexNormals();
    return g;
  });
