/**
 * The cinematic timeline. The whole site is a single scroll-driven film made of
 * 12 chapters. Every chapter owns an equal slice of global progress [0..1].
 * Camera keyframes, atmosphere and copy are all declared here so that
 * art-direction can be tuned in one place without touching scene code.
 */
export const SCENE_COUNT = 12;

export type SceneId =
  | "orchard" | "harvest" | "washing" | "cutting" | "spices" | "oil"
  | "creation" | "jars" | "showcase" | "shop" | "stories" | "finale";

export interface SceneCopy {
  id: SceneId;
  chapter: string;
  title: string;
  body: string;
  /** Height of the scroll section in viewport heights (longer = slower chapter). */
  length: number;
  /** Where overlay copy sits on screen. */
  align: "center" | "left" | "right" | "bottom";
}

export const SCENES: SceneCopy[] = [
  { id: "orchard", chapter: "Chapter I · The Orchard", title: "From Nature's Finest Mangoes to Your Dining Table", body: "Sixty years of orchards, one unhurried journey. Scroll to begin.", length: 2.2, align: "center" },
  { id: "harvest", chapter: "Chapter II · The Harvest", title: "Picked at the moment of perfect ripeness", body: "Our pickers walk the rows at dawn, gathering only firm, raw Rajapuri mangoes into hand-woven bamboo baskets — never shaken, never bruised.", length: 2, align: "left" },
  { id: "washing", chapter: "Chapter III · The Bath", title: "Washed three times in spring water", body: "Every mango is rinsed, brushed and sun-dried on stainless conveyors. Clean you can see — care you can taste.", length: 1.8, align: "right" },
  { id: "cutting", chapter: "Chapter IV · The Cut", title: "Hand-cut into perfect bite-sized pieces", body: "Seasoned blades, steady hands. Each mango is cut with its tender seed-shell intact — the secret to that legendary crunch.", length: 1.8, align: "left" },
  { id: "spices", chapter: "Chapter V · The Spices", title: "A symphony of sun-dried spices", body: "Kashmiri chilli, Salem turmeric, black mustard, fenugreek and rock salt — stone-ground in small batches every morning.", length: 2.2, align: "right" },
  { id: "oil", chapter: "Chapter VI · The Oil", title: "Cold-pressed mustard oil, poured slowly", body: "Wood-pressed kachi ghani oil, warmed and cooled before it meets the masala. Golden, glossy, deeply aromatic.", length: 1.8, align: "left" },
  { id: "creation", chapter: "Chapter VII · The Union", title: "Where mango meets masala", body: "Mango pieces tumble into the spiced oil and are folded by hand until every piece is coated in fiery gold.", length: 2, align: "right" },
  { id: "jars", chapter: "Chapter VIII · The Jar", title: "Sealed in glass, cured by the sun", body: "Filled by hand, topped with a layer of oil and rested for 21 days. Patience is our only preservative.", length: 1.8, align: "left" },
  { id: "showcase", chapter: "Chapter IX · The Masterpiece", title: "Aamora Heritage Mango Pickle", body: "Drag to rotate. Pinch or scroll inside inspect mode to look closer.", length: 2, align: "bottom" },
  { id: "shop", chapter: "Chapter X · Your Table", title: "Bring the orchard home", body: "", length: 2.4, align: "right" },
  { id: "stories", chapter: "Chapter XI · Loved Globally", title: "Stories from 40,000+ tables", body: "", length: 2.4, align: "center" },
  { id: "finale", chapter: "Chapter XII", title: "Crafted Traditionally. Loved Globally.", body: "", length: 2.4, align: "center" },
];

/** Global progress at which each scene starts, weighted by section length. */
const totalLength = SCENES.reduce((s, c) => s + c.length, 0);
export const SCENE_STARTS: number[] = [];
{
  let acc = 0;
  for (const s of SCENES) {
    SCENE_STARTS.push(acc / totalLength);
    acc += s.length;
  }
}
export const sceneStart = (i: number) => SCENE_STARTS[i] ?? 1;
export const sceneEnd = (i: number) => (i + 1 < SCENE_COUNT ? SCENE_STARTS[i + 1] : 1);
/** Local 0..1 progress of a scene given global progress. */
export const localProgress = (p: number, i: number) => {
  const a = sceneStart(i);
  const b = sceneEnd(i);
  return Math.min(1, Math.max(0, (p - a) / (b - a)));
};
export const sceneIndexAt = (p: number) => {
  for (let i = SCENE_COUNT - 1; i >= 0; i--) if (p >= SCENE_STARTS[i]) return i;
  return 0;
};

type V3 = [number, number, number];
export interface CameraKey {
  /** Scene index + local progress inside that scene. */
  scene: number;
  at: number;
  pos: V3;
  target: V3;
  /** Optional portrait/mobile override for framing. */
  mobile?: { pos: V3; target: V3 };
  fov?: number;
}

/** World anchors of each station along the -Z production line. */
export const STATIONS = {
  orchard: [0, 0, 0] as V3,
  washing: [0, 0, -40] as V3,
  cutting: [0, 0, -70] as V3,
  spices: [0, 2.5, -100] as V3,
  oil: [0, 0, -130] as V3,
  creation: [0, 0, -160] as V3,
  jars: [0, 0, -190] as V3,
  showcase: [0, 0, -220] as V3,
  stories: [0, 8, -250] as V3,
  finale: [0, 11, -300] as V3,
};

export const CAMERA_KEYS: CameraKey[] = [
  // I · Orchard — slow dolly through the rows toward the hero tree
  { scene: 0, at: 0, pos: [0, 3.2, 52], target: [0, 5, 0], fov: 42 },
  { scene: 0, at: 0.5, pos: [-7, 4.2, 30], target: [0, 4.6, 0] },
  { scene: 0, at: 1, pos: [3.2, 3.4, 12], target: [0, 4.4, 0], mobile: { pos: [3.5, 3.4, 15], target: [0, 4.2, 0] } },
  // II · Harvest — follow the falling mangoes down to grass level
  { scene: 1, at: 0.35, pos: [2.8, 1.1, 7.5], target: [0.4, 0.5, 2.5] },
  { scene: 1, at: 0.75, pos: [5.5, 2.1, 6], target: [0.5, 0.8, 2] },
  // III · Washing
  { scene: 2, at: 0, pos: [2, 3.6, -22], target: [0, 1.5, -40] },
  { scene: 2, at: 0.5, pos: [5, 2.5, -33], target: [0, 1.3, -40] },
  { scene: 2, at: 1, pos: [-3.6, 2.1, -35.5], target: [0, 1.1, -40.5] },
  // IV · Cutting — dramatic close-ups
  { scene: 3, at: 0.2, pos: [3, 2.6, -63], target: [0, 1.3, -70] },
  { scene: 3, at: 0.6, pos: [1.1, 1.7, -66.6], target: [0, 1.35, -70] },
  { scene: 3, at: 1, pos: [-2.6, 1.6, -66.4], target: [0, 1.2, -70] },
  // V · Spices — orbit around floating ingredients
  { scene: 4, at: 0.1, pos: [0, 3, -92], target: [0, 2.5, -100] },
  { scene: 4, at: 0.4, pos: [7, 3.6, -100], target: [0, 2.5, -100] },
  { scene: 4, at: 0.7, pos: [0.5, 4.2, -107.5], target: [0, 2.5, -100] },
  { scene: 4, at: 1, pos: [-6.6, 3, -101.5], target: [0, 2.4, -100] },
  // VI · Oil
  { scene: 5, at: 0.25, pos: [3, 3.6, -123], target: [0, 2, -130] },
  { scene: 5, at: 0.7, pos: [1.7, 2.1, -126.3], target: [0, 1.1, -130] },
  { scene: 5, at: 1, pos: [-2, 2.7, -125.5], target: [0, 1, -130] },
  // VII · Creation — top-down choreography then a sweeping orbit
  { scene: 6, at: 0.2, pos: [0, 5, -154.5], target: [0, 0.9, -160] },
  { scene: 6, at: 0.6, pos: [4, 3, -157], target: [0, 0.9, -160] },
  { scene: 6, at: 1, pos: [-3.4, 3.6, -156], target: [0, 1, -160] },
  // VIII · Jars
  { scene: 7, at: 0.2, pos: [0, 3, -180.5], target: [0, 1.5, -190] },
  { scene: 7, at: 0.6, pos: [5, 2, -185], target: [1, 1.4, -190] },
  { scene: 7, at: 1, pos: [-0.8, 2.3, -183.5], target: [0, 1.6, -190] },
  // IX · Showcase
  { scene: 8, at: 0.15, pos: [0, 2.7, -211.5], target: [0, 2.2, -220] },
  { scene: 8, at: 0.85, pos: [0, 2.45, -214.2], target: [0, 2.3, -220], mobile: { pos: [0, 2.5, -213], target: [0, 2.3, -220] } },
  // X · Shop — jar slides left to make room for the shop panel
  { scene: 9, at: 0.25, pos: [1.7, 2.5, -213.6], target: [1.7, 2.3, -220], mobile: { pos: [0, 1.6, -212.5], target: [0, 1.35, -220] } },
  { scene: 9, at: 0.85, pos: [1.75, 2.45, -213.9], target: [1.75, 2.3, -220], mobile: { pos: [0, 1.6, -212.5], target: [0, 1.35, -220] } },
  // XI · Stories — rise into a galaxy of spice particles
  { scene: 10, at: 0.3, pos: [0, 8, -236], target: [0, 8, -250] },
  { scene: 10, at: 1, pos: [0, 8.6, -240], target: [0, 8, -250] },
  // XII · Finale — pull back to reveal the mango logo
  { scene: 11, at: 0.35, pos: [0, 10, -264], target: [0, 11, -300], mobile: { pos: [0, 10, -250], target: [0, 11, -300] } },
  { scene: 11, at: 1, pos: [0, 11.2, -270], target: [0, 11.4, -300], mobile: { pos: [0, 11.2, -256], target: [0, 11.4, -300] } },
];

/** Atmosphere per scene: background/fog colour and fog distance. */
export const ATMOSPHERE: { color: string; near: number; far: number }[] = [
  { color: "#e9b06a", near: 30, far: 230 },
  { color: "#e3a862", near: 18, far: 150 },
  { color: "#16282b", near: 8, far: 45 },
  { color: "#1f130b", near: 6, far: 40 },
  { color: "#220a05", near: 8, far: 45 },
  { color: "#1d1005", near: 6, far: 38 },
  { color: "#210d05", near: 6, far: 38 },
  { color: "#140d08", near: 8, far: 40 },
  { color: "#0b0705", near: 8, far: 40 },
  { color: "#0b0705", near: 8, far: 40 },
  { color: "#160804", near: 10, far: 60 },
  { color: "#2a1205", near: 20, far: 120 },
];
