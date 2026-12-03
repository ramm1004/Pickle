"use client";
import { useEffect } from "react";
import { gsap, ScrollTrigger } from "@/lib/scroll";
import { SCENES, sceneEnd, sceneIndexAt, sceneStart } from "@/lib/scenes";
import { useExperience } from "@/lib/store";

/**
 * The film's projectionist.
 *  1. Maps native scroll → global story progress, section by section, so each
 *     DOM chapter lines up exactly with its 3D chapter regardless of height.
 *  2. Smooths that progress with a GSAP quickTo (cinematic inertia).
 *  3. Builds a scrubbed GSAP timeline per chapter that reveals & dismisses the
 *     copy (word-by-word headline rise, blur-to-sharp body text).
 */
export function useScrollDirector(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const setProgress = useExperience.getState().setProgress;
    const proxy = { p: 0 };
    const smooth = gsap.quickTo(proxy, "p", {
      duration: 1.1,
      ease: "power3.out",
      onUpdate: () => setProgress(proxy.p, sceneIndexAt(proxy.p)),
    });

    const sections = SCENES.map((s) => document.getElementById(s.id)!).filter(Boolean);
    let tops: number[] = [];
    let heights: number[] = [];
    const measure = () => {
      tops = sections.map((el) => el.offsetTop);
      heights = sections.map((el) => el.offsetHeight);
    };
    const update = () => {
      const y = window.scrollY;
      const last = sections.length - 1;
      let i = 0;
      while (i < last && y >= tops[i + 1]) i++;
      const span = i === last ? Math.max(1, heights[i] - window.innerHeight) : heights[i];
      const local = Math.min(1, Math.max(0, (y - tops[i]) / span));
      smooth(sceneStart(i) + local * (sceneEnd(i) - sceneStart(i)));
    };

    const ctx = gsap.context(() => {
      ScrollTrigger.create({ trigger: "#story", start: "top top", end: "bottom bottom", onUpdate: update, onRefresh: () => (measure(), update()) });

      sections.forEach((section, idx) => {
        const words = section.querySelectorAll("[data-word]");
        const reveals = section.querySelectorAll("[data-reveal]");
        const card = section.querySelector("[data-reveal-card]");
        const id = SCENES[idx].id;
        const interactive = id === "shop" || id === "stories" || id === "finale";
        const tl = gsap.timeline({
          scrollTrigger: { trigger: section, start: idx === 0 ? "top top" : "top 55%", end: "bottom bottom", scrub: 0.6 },
          defaults: { ease: "power2.out" },
        });
        if (idx === 0) {
          // Hero is visible on load; it only dissolves as the journey begins.
          tl.to({}, { duration: 0.35 })
            .to(section.querySelector("[data-hero]"), { autoAlpha: 0, y: -80, filter: "blur(12px)", duration: 0.35 })
            .to({}, { duration: 0.3 });
          return;
        }
        if (card) tl.fromTo(card, { autoAlpha: 0, y: 60, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.15 });
        if (words.length) tl.fromTo(words, { yPercent: 110 }, { yPercent: 0, stagger: 0.012, duration: 0.15 }, card ? "<0.03" : 0);
        if (reveals.length) tl.fromTo(reveals, { autoAlpha: 0, y: 30, filter: "blur(8px)" }, { autoAlpha: 1, y: 0, filter: "blur(0px)", stagger: 0.03, duration: 0.15 }, "<0.04");
        tl.to({}, { duration: 0.7 });
        if (!interactive) {
          // Dissolve while the sticky copy releases and the camera moves on.
          const out = [card, ...Array.from(reveals)].filter(Boolean);
          gsap.fromTo(
            out,
            { autoAlpha: 1, filter: "blur(0px)" },
            {
              autoAlpha: 0,
              filter: "blur(10px)",
              ease: "none",
              immediateRender: false,
              scrollTrigger: { trigger: section, start: "bottom 95%", end: "bottom 55%", scrub: 0.6 },
            },
          );
        }
      });

      // Hero intro once the loader lifts
      gsap.from("#orchard [data-word]", { yPercent: 115, duration: 1.4, stagger: 0.07, ease: "expo.out", delay: 0.9 });
      gsap.from("#orchard [data-reveal]", { autoAlpha: 0, y: 24, duration: 1.2, stagger: 0.12, delay: 1.4, ease: "power3.out" });
    });

    measure();
    update();
    const onResize = () => ScrollTrigger.refresh();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      ctx.revert();
    };
  }, [enabled]);
}
