"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useExperience } from "@/lib/store";
import { useScrollDirector } from "@/hooks/useScrollDirector";
import { Chapters } from "./ui/Chapters";
import { Loader } from "./ui/Loader";
import { Nav, ProgressRail } from "./ui/Nav";
import { CartDrawer, CheckoutModal, ContactModal } from "./ui/Commerce";
import { AudioEngine } from "./AudioEngine";

// The WebGL world is code-split and client-only: HTML/SEO content paints first.
const Experience = dynamic(() => import("./experience/Experience"), { ssr: false });

function detectQuality(): "high" | "low" {
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const small = window.innerWidth < 768;
  const cores = navigator.hardwareConcurrency ?? 8;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return coarse || small || cores <= 4 || reduced ? "low" : "high";
}

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function Story() {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  useEffect(() => {
    useExperience.getState().setQuality(detectQuality());
    const ok = hasWebGL();
    setWebgl(ok);
    if (!ok) useExperience.getState().setReady(true);
    // Always start the film from the first frame
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
  }, []);
  useScrollDirector(webgl !== null);

  return (
    <>
      {webgl ? <Experience /> : <div className="fixed inset-0 -z-0 bg-[radial-gradient(ellipse_at_top,#7a3d0b,#120a05_70%)]" aria-hidden />}
      <Loader />
      <Nav />
      <ProgressRail />
      <Chapters />
      <CartDrawer />
      <CheckoutModal />
      <ContactModal />
      <AudioEngine />
    </>
  );
}
