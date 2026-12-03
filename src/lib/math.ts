/** Small, allocation-free math helpers shared by scenes and the camera rig. */
export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Remaps v from [a,b] to [0,1] and clamps. */
export const range = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
export const smoothstep = (t: number) => t * t * (3 - 2 * t);
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const easeOutBack = (t: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

/** Deterministic PRNG (mulberry32) so procedural worlds are identical on every load. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Scroll-scrubbable ballistic fall with bounces. Pure function of time so the
 * animation plays identically forwards and backwards as the user scrolls.
 * Returns height above ground (y) and the horizontal travel ratio (0..1).
 */
export function bounceFall(t: number, h: number, g = 9.81, restitution = 0.38, bounces = 3) {
  if (t <= 0) return { y: h, travel: 0, landed: false };
  const t0 = Math.sqrt((2 * h) / g);
  if (t < t0) return { y: h - 0.5 * g * t * t, travel: (t / t0) * 0.55, landed: false };
  let v = g * t0 * restitution;
  let elapsed = t0;
  let travel = 0.55;
  for (let i = 0; i < bounces; i++) {
    const d = (2 * v) / g;
    if (t < elapsed + d) {
      const lt = t - elapsed;
      return { y: v * lt - 0.5 * g * lt * lt, travel: travel + (lt / d) * 0.45 * Math.pow(0.5, i), landed: true };
    }
    elapsed += d;
    travel += 0.45 * Math.pow(0.5, i);
    v *= restitution;
  }
  return { y: 0, travel: Math.min(travel, 1), landed: true };
}
