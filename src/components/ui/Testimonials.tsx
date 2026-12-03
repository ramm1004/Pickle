"use client";
import { motion } from "framer-motion";
import { TESTIMONIALS } from "@/lib/testimonials";

/**
 * Chapter XI — floating testimonial cards that "condense" out of the spice
 * galaxy: they emerge from a blurred golden burst, then drift weightlessly.
 */
export function Testimonials() {
  return (
    <div className="pointer-events-auto mx-auto w-full max-w-6xl px-5">
      <div className="text-center" data-reveal>
        <h2 className="mt-3 font-display text-4xl text-ivory text-cinema md:text-6xl">Stories from 40,000+ tables</h2>
        <p className="mt-3 text-sm text-ivory/70">
          <span className="text-gold">★★★★★</span> 4.9 average across 25,000+ verified reviews
        </p>
      </div>
      <div className="mt-8 grid max-h-[58svh] grid-cols-1 gap-4 overflow-y-auto pb-6 sm:grid-cols-2 md:mt-12 md:max-h-none md:grid-cols-3 md:overflow-visible">
        {TESTIMONIALS.map((t, i) => (
          <motion.article
            key={t.name}
            initial={{ opacity: 0, scale: 0.6, filter: "blur(16px)", y: 60 }}
            whileInView={{ opacity: 1, scale: 1, filter: "blur(0px)", y: 0 }}
            viewport={{ once: false, amount: 0.3 }}
            transition={{ duration: 1, delay: i * 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="relative"
          >
            {/* Spice burst the card condenses from */}
            <motion.span
              aria-hidden
              className="absolute inset-0 -z-10 rounded-3xl"
              initial={{ opacity: 0.9, scale: 0.4 }}
              whileInView={{ opacity: 0, scale: 1.6 }}
              viewport={{ once: false }}
              transition={{ duration: 1.4, delay: i * 0.12 }}
              style={{ background: `radial-gradient(circle, hsla(${t.hue},90%,55%,0.7), transparent 70%)` }}
            />
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 5 + (i % 3), repeat: Infinity, ease: "easeInOut", delay: i * 0.4 }}
              className={`h-full rounded-3xl p-6 glass gold-border ${i % 3 === 1 ? "md:translate-y-10" : ""}`}
            >
              <div className="flex items-center gap-3">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-full font-display text-lg font-semibold text-ink ring-2 ring-gold/60"
                  style={{ background: `linear-gradient(135deg, hsl(${t.hue},85%,70%), hsl(${t.hue + 25},90%,50%))` }}
                  role="img"
                  aria-label={`${t.name} photo`}
                >
                  {t.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                </div>
                <div>
                  <p className="font-semibold text-ivory">{t.name}</p>
                  <p className="text-xs text-ivory/55">{t.place}</p>
                </div>
              </div>
              <p className="mt-4 text-gold" aria-label={`${t.rating} out of 5 stars`}>
                {"★".repeat(t.rating)}
                <span className="text-white/20">{"★".repeat(5 - t.rating)}</span>
              </p>
              <h3 className="mt-2 font-display text-xl text-ivory">“{t.title}”</h3>
              <p className="mt-2 text-sm leading-relaxed text-ivory/75">{t.quote}</p>
              <p className="mt-4 text-[11px] uppercase tracking-widest text-gold/80">{t.product}</p>
              {t.story && <p className="mt-2 rounded-full bg-leaf/40 px-3 py-1 text-[11px] text-ivory/90">{t.story}</p>}
            </motion.div>
          </motion.article>
        ))}
      </div>
    </div>
  );
}
