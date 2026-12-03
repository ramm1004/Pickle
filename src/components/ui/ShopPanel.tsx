"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { COMBOS, PRODUCTS, SUBSCRIPTION_DISCOUNT, SUBSCRIPTION_INTERVALS, formatINR } from "@/lib/products";
import { useCart, useExperience } from "@/lib/store";

/**
 * Chapter X — Shop mode. A luxurious, glass-and-gold purchase console that
 * floats beside the 3D jar. Selecting a product recolours the jar's cloth cap
 * in real time; adding to cart makes the jar hop on its pedestal.
 */
export function ShopPanel() {
  const selected = useExperience((s) => s.selectedProduct);
  const setSelected = useExperience((s) => s.setSelectedProduct);
  const product = PRODUCTS.find((p) => p.id === selected) ?? PRODUCTS[0];
  const [variantId, setVariantId] = useState(product.variants[1]?.id ?? product.variants[0].id);
  const [qty, setQty] = useState(1);
  const [mode, setMode] = useState<"once" | "subscribe">("once");
  const [cadence, setCadence] = useState<number>(1);
  const [added, setAdded] = useState(false);
  const add = useCart((s) => s.add);
  const setCheckout = useCart((s) => s.setCheckout);

  const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  const unit = mode === "subscribe" ? Math.round(variant.price * (1 - SUBSCRIPTION_DISCOUNT)) : variant.price;

  const choose = (id: string) => {
    setSelected(id);
    const p = PRODUCTS.find((x) => x.id === id)!;
    setVariantId(p.variants[Math.min(1, p.variants.length - 1)].id);
  };
  const addToCart = () => {
    add({ kind: "variant", refId: variant.id, qty, subscriptionMonths: mode === "subscribe" ? cadence : undefined });
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };
  const buyNow = () => {
    add({ kind: "variant", refId: variant.id, qty, subscriptionMonths: mode === "subscribe" ? cadence : undefined });
    setCheckout(true);
  };

  return (
    <div className="pointer-events-auto w-full max-w-[470px] rounded-[28px] p-5 glass gold-border md:p-7" data-reveal>
      <p className="kicker">Chapter X · Your Table</p>
      <h2 className="mt-2 font-display text-3xl leading-tight text-ivory md:text-4xl">Bring the orchard home</h2>

      {/* Product selector */}
      <div className="mt-5 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Choose a pickle">
        {PRODUCTS.map((p) => (
          <button
            key={p.id}
            role="radio"
            aria-checked={p.id === product.id}
            onClick={() => choose(p.id)}
            className={`relative overflow-hidden rounded-2xl border px-3 py-3 text-left transition ${p.id === product.id ? "border-gold bg-gold/10" : "border-white/10 hover:border-white/30"}`}
          >
            <span className="absolute -right-3 -top-3 h-10 w-10 rounded-full opacity-60 blur-md" style={{ background: p.accent }} />
            <span className="block text-[13px] font-semibold leading-tight text-ivory">{p.name}</span>
            <span className="mt-1 flex gap-0.5" aria-label={`Heat ${p.heat} of 5`}>
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} className={`h-1.5 w-2.5 rounded-full ${i < p.heat ? "bg-chilli" : "bg-white/15"}`} />
              ))}
            </span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={product.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }}>
          <p className="mt-4 text-sm leading-relaxed text-ivory/75">{product.description}</p>
          <p className="mt-2 text-xs text-gold">
            ★ {product.rating} · {product.reviews.toLocaleString("en-IN")} reviews · {product.notes.join(" · ")}
          </p>
        </motion.div>
      </AnimatePresence>

      {/* Size */}
      <div className="mt-5 flex flex-wrap gap-2" role="radiogroup" aria-label="Jar size">
        {product.variants.map((v) => (
          <button key={v.id} role="radio" aria-checked={v.id === variant.id} onClick={() => setVariantId(v.id)} className={`chip ${v.id === variant.id ? "chip-active" : ""}`}>
            {v.label} · {formatINR(v.price)}
          </button>
        ))}
      </div>

      {/* Purchase type */}
      <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl bg-black/30 p-1" role="radiogroup" aria-label="Purchase type">
        {(["once", "subscribe"] as const).map((m) => (
          <button key={m} role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className="relative rounded-xl px-3 py-2.5 text-sm font-medium">
            {mode === m && <motion.span layoutId="mode-pill" className="absolute inset-0 rounded-xl bg-gold" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
            <span className={`relative ${mode === m ? "text-ink" : "text-ivory/80"}`}>
              {m === "once" ? "One-time" : `Subscribe · save ${SUBSCRIPTION_DISCOUNT * 100}%`}
            </span>
          </button>
        ))}
      </div>
      <AnimatePresence>
        {mode === "subscribe" && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mt-3 flex flex-wrap gap-2">
              {SUBSCRIPTION_INTERVALS.map((it) => (
                <button key={it.months} onClick={() => setCadence(it.months)} className={`chip text-xs ${cadence === it.months ? "chip-active" : ""}`}>
                  {it.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-ivory/60">Skip, swap or cancel anytime. Free delivery on every subscription box.</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quantity + price */}
      <div className="mt-5 flex items-center justify-between">
        <div className="flex items-center gap-1 rounded-full border border-white/15 p-1" aria-label="Quantity">
          <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="h-9 w-9 rounded-full text-lg hover:bg-white/10" aria-label="Decrease quantity">
            −
          </button>
          <div className="relative h-9 w-8 overflow-hidden text-center">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={qty} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }} className="absolute inset-0 flex items-center justify-center font-semibold tabular-nums">
                {qty}
              </motion.span>
            </AnimatePresence>
          </div>
          <button onClick={() => setQty((q) => Math.min(20, q + 1))} className="h-9 w-9 rounded-full text-lg hover:bg-white/10" aria-label="Increase quantity">
            +
          </button>
        </div>
        <div className="text-right">
          {(mode === "subscribe" || variant.compareAt) && (
            <span className="mr-2 text-sm text-ivory/40 line-through">{formatINR((variant.compareAt ?? variant.price) * qty)}</span>
          )}
          <span className="font-display text-3xl text-gold">{formatINR(unit * qty)}</span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <button onClick={addToCart} className="btn-ghost relative !px-4" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={added ? "y" : "n"} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }}>
              {added ? "✓ Added" : "Add to Cart"}
            </motion.span>
          </AnimatePresence>
        </button>
        <button onClick={buyNow} className="btn-primary !px-4">
          Buy Now
        </button>
      </div>

      {/* Combos */}
      <div className="mt-6 border-t border-white/10 pt-5">
        <p className="kicker">Combo packs</p>
        <div className="-mx-1 mt-3 flex snap-x gap-3 overflow-x-auto px-1 pb-1">
          {COMBOS.map((c) => (
            <motion.div key={c.id} whileHover={{ y: -4 }} className="min-w-[200px] snap-start rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-ivory">{c.name}</span>
                {c.badge && <span className="rounded-full bg-chilli/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">{c.badge}</span>}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-ivory/60">{c.description}</p>
              <div className="mt-3 flex items-center justify-between">
                <span>
                  <span className="text-gold">{formatINR(c.price)}</span>
                  <span className="ml-1.5 text-xs text-ivory/40 line-through">{formatINR(c.compareAt)}</span>
                </span>
                <button onClick={() => add({ kind: "combo", refId: c.id, qty: 1 })} className="rounded-full bg-gold/90 px-3 py-1 text-xs font-semibold text-ink hover:bg-gold">
                  Add
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
      <p className="mt-4 text-center text-[11px] text-ivory/50">Free shipping over ₹999 · Ships worldwide · 100% leak-proof guarantee</p>
    </div>
  );
}
