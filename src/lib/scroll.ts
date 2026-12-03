"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import type { SceneId } from "./scenes";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

/** Cinematic jump to a chapter. `offset` (0..1) lands partway into it. */
export function scrollToScene(id: SceneId, offset = 0.12) {
  const el = document.getElementById(id);
  if (!el) return;
  const y = el.offsetTop + el.offsetHeight * offset;
  const distance = Math.abs(window.scrollY - y);
  gsap.to(window, { scrollTo: { y, autoKill: true }, duration: Math.min(4, 1 + distance / 4000), ease: "power2.inOut" });
}

export { gsap, ScrollTrigger };
