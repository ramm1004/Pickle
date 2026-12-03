"use client";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FREE_SHIPPING_THRESHOLD, formatINR, priceCart } from "@/lib/products";
import { useCart } from "@/lib/store";
import { BRAND } from "@/lib/brand";
import { MangoMark } from "./MangoMark";

const overlay = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } };

function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}

/** Locks page scroll and closes on Escape while a modal/drawer is open. */
function useModal(open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);
}

/* ----------------------------------------------------------------------- */

export function CartDrawer() {
  const mounted = useMounted();
  const { lines, open, setOpen, setQty, remove, setCheckout } = useCart();
  const close = () => setOpen(false);
  useModal(open, close);
  const cart = useMemo(() => priceCart(lines), [lines]);
  const toFree = Math.max(0, FREE_SHIPPING_THRESHOLD - cart.subtotal);
  if (!mounted) return null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60]" {...overlay}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={close} />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 260, damping: 32 }}
            className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-[#140b06] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
              <h2 className="font-display text-3xl">Your basket</h2>
              <button onClick={close} className="h-10 w-10 rounded-full hover:bg-white/10" aria-label="Close cart">
                ✕
              </button>
            </div>
            <div className="px-6 pt-4">
              <p className="text-xs text-ivory/70">{toFree > 0 ? `Add ${formatINR(toFree)} more for free shipping` : "You've unlocked free shipping ✨"}</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                <motion.div className="h-full bg-gradient-to-r from-chilli to-gold" animate={{ width: `${Math.min(100, (cart.subtotal / FREE_SHIPPING_THRESHOLD) * 100)}%` }} />
              </div>
            </div>
            <ul className="flex-1 space-y-3 overflow-y-auto px-6 py-5">
              <AnimatePresence initial={false}>
                {cart.lines.length === 0 && (
                  <motion.li {...overlay} className="flex flex-col items-center py-16 text-center text-ivory/60">
                    <MangoMark className="h-14 w-14 opacity-60" />
                    <p className="mt-4">Your basket is waiting for its first mango.</p>
                  </motion.li>
                )}
                {cart.lines.map((l) => (
                  <motion.li key={l.key} layout initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} className="flex gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-gold/30 to-chilli/30">
                      <MangoMark className="h-9 w-9" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold">{l.name}</p>
                      <p className="text-xs text-ivory/60">{l.detail}</p>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center gap-1 rounded-full border border-white/15">
                          <button className="h-7 w-7" onClick={() => setQty(l.key, l.qty - 1)} aria-label={`Decrease ${l.name}`}>
                            −
                          </button>
                          <span className="w-5 text-center text-sm tabular-nums">{l.qty}</span>
                          <button className="h-7 w-7" onClick={() => setQty(l.key, l.qty + 1)} aria-label={`Increase ${l.name}`}>
                            +
                          </button>
                        </div>
                        <span className="text-gold">{formatINR(l.lineTotal)}</span>
                      </div>
                    </div>
                    <button onClick={() => remove(l.key)} className="self-start text-ivory/40 hover:text-chilli" aria-label={`Remove ${l.name}`}>
                      ✕
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            <div className="border-t border-white/10 px-6 py-5">
              <Row label="Subtotal" value={formatINR(cart.subtotal)} />
              <Row label="Shipping" value={cart.shipping ? formatINR(cart.shipping) : "Free"} />
              <Row label="Total" value={formatINR(cart.total)} strong />
              <button disabled={!cart.lines.length} onClick={() => setCheckout(true)} className="btn-primary mt-4 w-full disabled:opacity-40">
                Checkout securely
              </button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between py-1 ${strong ? "mt-1 border-t border-white/10 pt-3 text-lg font-semibold text-gold" : "text-sm text-ivory/70"}`}>
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}

/* ----------------------------------------------------------------------- */

type Status = { state: "idle" } | { state: "sending" } | { state: "done"; orderId: string; total: number } | { state: "error"; message: string };

export function CheckoutModal() {
  const mounted = useMounted();
  const { lines, checkout, setCheckout, clear } = useCart();
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const close = () => {
    setCheckout(false);
    if (status.state === "done") setStatus({ state: "idle" });
  };
  useModal(checkout, close);
  const cart = useMemo(() => priceCart(lines), [lines]);
  if (!mounted) return null;

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setStatus({ state: "sending" });
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customer: form, lines: lines.map(({ kind, refId, qty, subscriptionMonths }) => ({ kind, refId, qty, subscriptionMonths })) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong");
      clear();
      setStatus({ state: "done", orderId: data.orderId, total: data.total });
    } catch (err) {
      setStatus({ state: "error", message: (err as Error).message });
    }
  };

  return (
    <AnimatePresence>
      {checkout && (
        <motion.div className="fixed inset-0 z-[70] flex items-end justify-center p-0 sm:items-center sm:p-6" {...overlay}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={close} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Checkout"
            initial={{ y: 60, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
            className="relative max-h-[92svh] w-full max-w-2xl overflow-y-auto rounded-t-[28px] bg-[#140b06] p-6 sm:rounded-[28px] sm:p-9 gold-border"
          >
            <button onClick={close} className="absolute right-5 top-5 h-10 w-10 rounded-full hover:bg-white/10" aria-label="Close checkout">
              ✕
            </button>
            {status.state === "done" ? (
              <div className="py-10 text-center">
                <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring" }}>
                  <MangoMark className="mx-auto h-20 w-20" />
                </motion.div>
                <h2 className="mt-6 font-display text-4xl">Dhanyavaad!</h2>
                <p className="mt-3 text-ivory/70">
                  Order <span className="font-mono text-gold">{status.orderId}</span> confirmed — {formatINR(status.total)}.
                </p>
                <p className="mt-1 text-sm text-ivory/50">Your jars are being hand-packed. A confirmation is on its way to your inbox.</p>
                <button onClick={close} className="btn-primary mt-8">
                  Back to the story
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="grid gap-6 md:grid-cols-[1fr_220px]">
                <div className="space-y-3">
                  <p className="kicker">Secure checkout</p>
                  <h2 className="font-display text-3xl">Where should we send the sunshine?</h2>
                  <input required name="name" autoComplete="name" placeholder="Full name" className="field" />
                  <div className="grid grid-cols-2 gap-3">
                    <input required type="email" name="email" autoComplete="email" placeholder="Email" className="field" />
                    <input required type="tel" name="phone" autoComplete="tel" pattern="[0-9+\s-]{8,}" placeholder="Phone" className="field" />
                  </div>
                  <input required name="address" autoComplete="street-address" placeholder="Address" className="field" />
                  <div className="grid grid-cols-3 gap-3">
                    <input required name="city" autoComplete="address-level2" placeholder="City" className="field" />
                    <input required name="postcode" autoComplete="postal-code" placeholder="PIN / ZIP" className="field" />
                    <input required name="country" autoComplete="country-name" defaultValue="India" className="field" />
                  </div>
                  <fieldset className="grid grid-cols-2 gap-3 pt-1">
                    <legend className="sr-only">Payment method</legend>
                    {[
                      ["upi", "UPI / Cards"],
                      ["cod", "Cash on delivery"],
                    ].map(([v, l], i) => (
                      <label key={v} className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm has-[:checked]:border-gold has-[:checked]:bg-gold/10">
                        <input type="radio" name="payment" value={v} defaultChecked={i === 0} className="accent-[#FFB300]" />
                        {l}
                      </label>
                    ))}
                  </fieldset>
                  {status.state === "error" && <p className="text-sm text-red-400">{status.message}</p>}
                </div>
                <div className="rounded-2xl bg-white/[0.04] p-4">
                  <p className="kicker">Summary</p>
                  <ul className="mt-3 space-y-2 text-sm">
                    {cart.lines.map((l) => (
                      <li key={l.key} className="flex justify-between gap-2">
                        <span className="text-ivory/80">
                          {l.qty}× {l.name}
                        </span>
                        <span className="tabular-nums">{formatINR(l.lineTotal)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 border-t border-white/10 pt-3">
                    <Row label="Shipping" value={cart.shipping ? formatINR(cart.shipping) : "Free"} />
                    <Row label="Total" value={formatINR(cart.total)} strong />
                  </div>
                  <button disabled={status.state === "sending" || !cart.lines.length} className="btn-primary mt-4 w-full disabled:opacity-50">
                    {status.state === "sending" ? "Placing order…" : `Pay ${formatINR(cart.total)}`}
                  </button>
                  <p className="mt-3 text-center text-[10px] text-ivory/40">256-bit encrypted · Easy returns</p>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ----------------------------------------------------------------------- */

export function ContactModal() {
  const mounted = useMounted();
  const { contact, setContact } = useCart();
  const [sent, setSent] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const close = () => setContact(false);
  useModal(contact, close);
  if (!mounted) return null;

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSent("sending");
    const body = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    setSent(res?.ok ? "sent" : "error");
  };

  return (
    <AnimatePresence>
      {contact && (
        <motion.div className="fixed inset-0 z-[70] flex items-center justify-center p-4" {...overlay}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={close} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Contact us"
            initial={{ scale: 0.95, opacity: 0, y: 30 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="relative w-full max-w-lg rounded-[28px] bg-[#140b06] p-7 gold-border"
          >
            <button onClick={close} className="absolute right-5 top-5 h-10 w-10 rounded-full hover:bg-white/10" aria-label="Close">
              ✕
            </button>
            <p className="kicker">Say namaste</p>
            <h2 className="mt-2 font-display text-3xl">We&apos;d love to hear from you</h2>
            <p className="mt-2 text-sm text-ivory/60">
              Bulk orders, gifting, stockists or just a recipe question — {BRAND.email} · {BRAND.phone}
            </p>
            {sent === "sent" ? (
              <p className="mt-8 rounded-2xl bg-leaf/30 p-5 text-center">Thank you! We&apos;ll reply within one business day. 🥭</p>
            ) : (
              <form onSubmit={submit} className="mt-6 space-y-3">
                <input required name="name" placeholder="Your name" className="field" />
                <input required type="email" name="email" placeholder="Email" className="field" />
                <textarea required name="message" rows={4} placeholder="How can we help?" className="field resize-none" />
                {sent === "error" && <p className="text-sm text-red-400">Couldn&apos;t send — please email us directly.</p>}
                <button disabled={sent === "sending"} className="btn-primary w-full">
                  {sent === "sending" ? "Sending…" : "Send message"}
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
