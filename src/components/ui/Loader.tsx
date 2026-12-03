"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useExperience } from "@/lib/store";
import { BRAND } from "@/lib/brand";
import { MangoMark } from "./MangoMark";

/** Cinematic preloader: counts up while shaders compile, then curtains open. */
export function Loader() {
  const ready = useExperience((s) => s.ready);
  const [count, setCount] = useState(0);
  const [forced, setForced] = useState(false);
  const done = (ready && count >= 100) || forced;

  useEffect(() => {
    const id = setInterval(() => setCount((c) => Math.min(ready ? 100 : 92, c + (ready ? 7 : Math.max(1, (92 - c) / 14)))), 40);
    return () => clearInterval(id);
  }, [ready]);
  useEffect(() => {
    const t = setTimeout(() => setForced(true), 15000); // never block the visitor
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    document.documentElement.style.overflow = done ? "" : "hidden";
  }, [done]);

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-ink"
          exit={{ clipPath: "inset(0 0 100% 0)" }}
          transition={{ duration: 1.1, ease: [0.76, 0, 0.24, 1] }}
          role="status"
          aria-live="polite"
        >
          <motion.div initial={{ scale: 0.6, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ duration: 1.2, ease: "easeOut" }}>
            <MangoMark className="h-20 w-20 drop-shadow-[0_0_40px_rgba(255,179,0,0.5)]" />
          </motion.div>
          <p className="mt-6 font-display text-4xl italic text-ivory">{BRAND.name}</p>
          <p className="kicker mt-2">{BRAND.tagline}</p>
          <div className="mt-10 h-px w-56 overflow-hidden bg-white/10">
            <div className="h-full bg-gradient-to-r from-chilli via-gold to-mango transition-[width] duration-200" style={{ width: `${count}%` }} />
          </div>
          <p className="mt-3 font-mono text-xs tabular-nums text-ivory/50">{Math.floor(count)}% · ripening the orchard</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
