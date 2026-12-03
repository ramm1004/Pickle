// Copies the Draco WASM decoder shipped with three.js into /public/draco so
// compressed .glb models can be decoded locally (no third-party CDN).
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const src = resolve("node_modules/three/examples/jsm/libs/draco/gltf");
const dest = resolve("public/draco");
if (existsSync(src)) {
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
  console.log("[draco] decoder copied to public/draco");
}
