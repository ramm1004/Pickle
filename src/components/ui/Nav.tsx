"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useCart, useExperience } from "@/lib/store";
import { SCENES } from "@/lib/scenes";
import { scrollToScene } from "@/lib/scroll";
import { BRAND } from "@/lib/brand";
import { MangoMark } from "./MangoMark";

export function Nav() {
  const active = useExperience((s) => s.activeScene);
  const audio = useExperience((s) => s.audio);
  const toggleAudio = useExperience((s) => s.toggleAudio);
  const lines = useCart((s) => s.lines);
  const pulse = useCart((s) => s.pulse);
  const setOpen = useCart((s) => s.setOpen);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const count = mounted ? lines.reduce((s, l) => s + l.qty, 0) : 0;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-5 py-4 md:px-10 md:py-6">
      <button onClick={() => scrollToScene("orchard", 0)} className="pointer-events-auto flex items-center gap-2" aria-label={`${BRAND.name} home`}>
        <MangoMark className="h-9 w-9" />
        <span className="font-display text-2xl italic tracking-wide text-ivory text-cinema">{BRAND.name}</span>
      </button>

      <div className="hidden items-center gap-3 md:flex" aria-live="polite">
        <AnimatePresence mode="wait">
          <motion.span
            key={active}
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -12, opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="kicker text-cinema"
          >
            {SCENES[active]?.chapter}
          </motion.span>
        </AnimatePresence>
      </div>

      <nav className="pointer-events-auto flex items-center gap-2 md:gap-3" aria-label="Primary">
        <button
          onClick={toggleAudio}
          className="hidden h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/20 backdrop-blur-md transition hover:border-gold sm:flex"
          aria-pressed={audio}
          aria-label={audio ? "Mute ambient sound" : "Play ambient sound"}
        >
          <span className="flex h-4 items-end gap-[3px]">
            {[0, 1, 2, 3].map((i) => (
              <motion.span
                key={i}
                className="w-[3px] rounded-full bg-gold"
                animate={audio ? { height: ["30%", "100%", "50%", "80%", "30%"] } : { height: "30%" }}
                transition={{ duration: 1.1, repeat: audio ? Infinity : 0, delay: i * 0.15 }}
              />
            ))}
          </span>
        </button>
        <button onClick={() => scrollToScene("shop", 0.2)} className="hidden rounded-full border border-white/20 bg-black/20 px-5 py-2.5 text-sm font-medium backdrop-blur-md transition hover:border-gold hover:text-gold sm:block">
          Shop
        </button>
        <motion.button
          key={pulse}
          animate={pulse ? { scale: [1, 1.25, 1] } : undefined}
          transition={{ duration: 0.5 }}
          onClick={() => setOpen(true)}
          className="relative flex h-11 items-center gap-2 rounded-full bg-gold px-4 text-sm font-semibold text-ink shadow-[0_8px_30px_-8px_rgba(255,179,0,0.8)]"
          aria-label={`Open cart, ${count} items`}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 7h12l-1 13H7L6 7Z" />
            <path d="M9 7a3 3 0 0 1 6 0" />
          </svg>
          <span className="tabular-nums">{count}</span>
        </motion.button>
      </nav>
    </header>
  );
}

/** Right-edge chapter rail (desktop) and bottom progress bar (mobile). */
export function ProgressRail() {
  const active = useExperience((s) => s.activeScene);
  const bar = useRef<HTMLDivElement>(null);
  // Written directly to the DOM — no React re-render per scroll frame.
  useEffect(
    () =>
      useExperience.subscribe((s) => {
        if (bar.current) bar.current.style.transform = `scaleX(${s.progress})`;
      }),
    [],
  );
  return (
    <>
      <nav className="pointer-events-auto fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-3 lg:flex" aria-label="Chapters">
        {SCENES.map((s, i) => (
          <button key={s.id} onClick={() => scrollToScene(s.id)} className="group relative flex items-center justify-end" aria-label={s.chapter} aria-current={i === active ? "step" : undefined}>
            <span className="pointer-events-none absolute right-6 whitespace-nowrap rounded-full bg-black/50 px-3 py-1 text-[11px] text-ivory opacity-0 backdrop-blur transition group-hover:opacity-100">
              {s.chapter}
            </span>
            <span className={`block h-[2px] rounded-full transition-all duration-500 ${i === active ? "w-8 bg-gold" : i < active ? "w-4 bg-ivory/70" : "w-4 bg-ivory/25"}`} />
          </button>
        ))}
      </nav>
      <div className="fixed inset-x-0 bottom-0 z-30 h-[3px] bg-white/10 lg:hidden">
        <div ref={bar} className="h-full origin-left scale-x-0 bg-gradient-to-r from-chilli via-gold to-mango" />
      </div>
    </>
  );
}
