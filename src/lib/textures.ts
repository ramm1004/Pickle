import * as THREE from "three";
import { BRAND } from "./brand";

/**
 * Procedural canvas textures. Generating these at runtime keeps the initial
 * payload tiny (no image downloads) while still giving us crisp labels, soft
 * clouds and woven baskets. Every factory is memoised.
 */
const cache = new Map<string, THREE.Texture>();
const memo = <T extends THREE.Texture>(key: string, make: () => T): T => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as T;
};

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

export const cloudTexture = () =>
  memo("cloud", () => {
    const [c, g] = canvas(256, 256);
    for (let i = 0; i < 26; i++) {
      const x = 128 + (Math.sin(i * 12.9898) * 0.5) * 140;
      const y = 140 + (Math.cos(i * 78.233) * 0.5) * 50;
      const r = 40 + ((i * 37) % 40);
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, "rgba(255,255,255,0.55)");
      grd.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grd;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });

export const weaveTexture = () =>
  memo("weave", () => {
    const [c, g] = canvas(256, 256);
    g.fillStyle = "#8a5a2b";
    g.fillRect(0, 0, 256, 256);
    const s = 32;
    for (let y = 0; y < 256; y += s)
      for (let x = 0; x < 256; x += s) {
        const horiz = ((x + y) / s) % 2 === 0;
        const grd = horiz ? g.createLinearGradient(x, y, x, y + s) : g.createLinearGradient(x, y, x + s, y);
        grd.addColorStop(0, "#6b4219");
        grd.addColorStop(0.5, "#d9a35b");
        grd.addColorStop(1, "#6b4219");
        g.fillStyle = grd;
        g.fillRect(x + 2, y + 2, s - 4, s - 4);
      }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(6, 2);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });

/** Wrap-around jar label with ornamental border, drawn like a block-print. */
export const labelTexture = () =>
  memo("label", () => {
    const W = 2048;
    const H = 640;
    const [c, g] = canvas(W, H);
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#FFF8E1");
    bg.addColorStop(1, "#F6E3B4");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    // Paisley-ish border bands
    g.fillStyle = "#C62828";
    g.fillRect(0, 0, W, 54);
    g.fillRect(0, H - 54, W, 54);
    g.fillStyle = "#FFB300";
    for (let x = 18; x < W; x += 44) {
      g.beginPath();
      g.arc(x, 27, 9, 0, Math.PI * 2);
      g.arc(x, H - 27, 9, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = "#1B5E20";
    g.lineWidth = 6;
    g.strokeRect(70, 78, W - 140, H - 156);
    // Front panel (centred at u=0.5 so it faces the camera)
    g.textAlign = "center";
    g.fillStyle = "#1B5E20";
    g.font = "600 46px Georgia, serif";
    g.fillText(`EST. ${BRAND.founded}  ·  HANDCRAFTED IN INDIA`, W / 2, 170);
    g.fillStyle = "#C62828";
    g.font = "italic 700 190px Georgia, serif";
    g.fillText(BRAND.name, W / 2, 360);
    g.fillStyle = "#3a200b";
    g.font = "600 58px Georgia, serif";
    g.fillText(BRAND.tagline.toUpperCase(), W / 2, 450);
    g.font = "400 40px Georgia, serif";
    g.fillText("Raw Rajapuri mango · Cold-pressed mustard oil · 500 g", W / 2, 520);
    // Mango emblems on either side
    for (const x of [W * 0.2, W * 0.8]) {
      g.save();
      g.translate(x, 320);
      g.rotate(-0.4);
      const mg = g.createRadialGradient(-20, -30, 10, 0, 0, 110);
      mg.addColorStop(0, "#FFE082");
      mg.addColorStop(0.6, "#FFB300");
      mg.addColorStop(1, "#E65100");
      g.fillStyle = mg;
      g.beginPath();
      g.ellipse(0, 0, 70, 105, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#2E7D32";
      g.beginPath();
      g.ellipse(40, -110, 22, 60, 0.9, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });

/** Printed cloth cap (the traditional fabric tie on pickle jars). */
export const clothTexture = () =>
  memo("cloth", () => {
    const [c, g] = canvas(256, 256);
    g.fillStyle = "#B71C1C";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#FFC107";
    for (let y = 8; y < 256; y += 32)
      for (let x = ((y / 32) % 2) * 16 + 8; x < 256; x += 32) {
        g.beginPath();
        g.arc(x, y, 5, 0, Math.PI * 2);
        g.fill();
      }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 3);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });

/**
 * Rasterises the brand wordmark + a mango glyph and returns evenly spaced 3D
 * points inside the filled shape — used to choreograph thousands of mangoes
 * into the logo in the finale.
 */
export function sampleLogoPoints(maxPoints: number, width: number): Float32Array {
  const W = 900;
  const H = 300;
  const [, g] = canvas(W, H);
  g.fillStyle = "#000";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "italic 900 190px Georgia, serif";
  g.fillText(BRAND.name, W / 2 + 40, H / 2 + 10);
  // Mango glyph to the left of the wordmark
  g.save();
  g.translate(95, 150);
  g.rotate(-0.45);
  g.beginPath();
  g.ellipse(0, 0, 52, 80, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(34, -86, 13, 38, 0.9, 0, Math.PI * 2);
  g.fill();
  g.restore();

  const data = g.getImageData(0, 0, W, H).data;
  const filled: number[] = [];
  const step = 4;
  for (let y = 0; y < H; y += step)
    for (let x = 0; x < W; x += step) if (data[(y * W + x) * 4] > 128) filled.push(x, y);

  const total = filled.length / 2;
  const n = Math.min(maxPoints, total);
  const out = new Float32Array(n * 3);
  const scale = width / W;
  for (let i = 0; i < n; i++) {
    const j = Math.floor((i / n) * total);
    out[i * 3] = (filled[j * 2] - W / 2) * scale;
    out[i * 3 + 1] = -(filled[j * 2 + 1] - H / 2) * scale;
    out[i * 3 + 2] = (Math.sin(j * 1.7) * 0.5) * scale * 6;
  }
  return out;
}

/** Tiling grass/soil noise for the orchard floor. */
export const grassTexture = () =>
  memo("grass", () => {
    const S = 512;
    const [c, g] = canvas(S, S);
    g.fillStyle = "#4c6b22";
    g.fillRect(0, 0, S, S);
    // Every stamp is drawn at its 9 wrapped positions so the tile is seamless.
    const wrap = (draw: (x: number, y: number) => void, x: number, y: number) => {
      for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) draw(x + dx, y + dy);
    };
    for (let i = 0; i < 60; i++) {
      const x = (Math.sin(i * 13.1) * 0.5 + 0.5) * S;
      const y = (Math.cos(i * 7.7) * 0.5 + 0.5) * S;
      wrap((px, py) => {
        const grd = g.createRadialGradient(px, py, 0, px, py, 60);
        grd.addColorStop(0, i % 3 ? "rgba(120,90,40,0.22)" : "rgba(40,70,20,0.3)");
        grd.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = grd;
        g.fillRect(px - 60, py - 60, 120, 120);
      }, x, y);
    }
    for (let i = 0; i < 9000; i++) {
      const x = (Math.sin(i * 91.7) * 0.5 + 0.5) * S;
      const y = (Math.cos(i * 47.3) * 0.5 + 0.5) * S;
      const l = 22 + ((i * 13) % 30);
      g.fillStyle = `hsla(${70 + ((i * 7) % 30)}, ${40 + (i % 25)}%, ${l}%, 0.5)`;
      wrap((px, py) => g.fillRect(px, py, 2, 5 + (i % 6)), x, y);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(70, 33);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });

/** Chunky masala-coated pickle mass seen through the jar glass. */
export const pickleTexture = () =>
  memo("pickle", () => {
    const [c, g] = canvas(512, 512);
    g.fillStyle = "#7a1d06";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      const x = (Math.sin(i * 12.989) * 0.5 + 0.5) * 512;
      const y = (Math.cos(i * 78.233) * 0.5 + 0.5) * 512;
      const w = 18 + (i % 5) * 7;
      const h = 14 + (i % 4) * 6;
      g.save();
      g.translate(x, y);
      g.rotate(i);
      g.fillStyle = ["#c2410c", "#d9530f", "#e8891a", "#a52a0a", "#f0b13a"][i % 5];
      g.beginPath();
      g.roundRect(-w / 2, -h / 2, w, h, 6);
      g.fill();
      if (i % 3 === 0) {
        g.fillStyle = "#4b6b16";
        g.fillRect(-w / 2, -h / 2, w, 4);
      }
      g.restore();
    }
    for (let i = 0; i < 600; i++) {
      g.fillStyle = i % 2 ? "rgba(30,10,0,0.8)" : "rgba(255,220,120,0.6)";
      g.beginPath();
      g.arc((Math.sin(i * 3.1) * 0.5 + 0.5) * 512, (Math.cos(i * 5.3) * 0.5 + 0.5) * 512, 2.2, 0, Math.PI * 2);
      g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });

/** Scrolling stripes for the conveyor belt. */
export const beltTexture = () =>
  memo("belt", () => {
    const [c, g] = canvas(256, 64);
    g.fillStyle = "#2a2d30";
    g.fillRect(0, 0, 256, 64);
    g.fillStyle = "#3d4246";
    for (let x = 0; x < 256; x += 16) g.fillRect(x, 0, 6, 64);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(10, 1);
    return t;
  });

/** Polished terracotta / stone tiles for the artisan workshop floor. */
export const tileTexture = () =>
  memo("tile", () => {
    const S = 256;
    const [c, g] = canvas(S, S);
    g.fillStyle = "#120b07";
    g.fillRect(0, 0, S, S);
    const tones = ["#2b1a10", "#26170e", "#301d12", "#231409"];
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) {
        g.fillStyle = tones[y * 2 + x];
        g.fillRect(x * 128 + 3, y * 128 + 3, 122, 122);
      }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(40, 100);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });
