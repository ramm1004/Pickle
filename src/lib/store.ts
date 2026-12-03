"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { CartLine } from "./products";

export type Quality = "high" | "low";

/**
 * Experience store. `progress` is written ~60×/s by the scroll timeline, so 3D
 * code must read it with `useExperience.getState()` inside `useFrame` (no React
 * re-render). Only coarse values like `activeScene` are consumed reactively.
 */
interface ExperienceState {
  progress: number;
  activeScene: number;
  ready: boolean;
  quality: Quality;
  inspect: boolean;
  audio: boolean;
  /** Product currently selected in the shop (recolours the showcase jar). */
  selectedProduct: string;
  setSelectedProduct: (id: string) => void;
  setProgress: (p: number, scene: number) => void;
  setReady: (r: boolean) => void;
  setQuality: (q: Quality) => void;
  setInspect: (v: boolean) => void;
  toggleAudio: () => void;
}

export const useExperience = create<ExperienceState>((set, get) => ({
  progress: 0,
  activeScene: 0,
  ready: false,
  quality: "high",
  inspect: false,
  audio: false,
  selectedProduct: "heritage",
  setSelectedProduct: (selectedProduct) => set({ selectedProduct }),
  setProgress: (progress, scene) =>
    get().activeScene === scene ? set({ progress }) : set({ progress, activeScene: scene }),
  setReady: (ready) => set({ ready }),
  setQuality: (quality) => set({ quality }),
  setInspect: (inspect) => set({ inspect }),
  toggleAudio: () => set({ audio: !get().audio }),
}));

interface CartState {
  lines: CartLine[];
  open: boolean;
  checkout: boolean;
  contact: boolean;
  /** Short-lived flag used to trigger the "flying jar" add-to-cart animation. */
  pulse: number;
  add: (line: Omit<CartLine, "key">) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
  setCheckout: (v: boolean) => void;
  setContact: (v: boolean) => void;
}

const lineKey = (l: Omit<CartLine, "key">) => `${l.kind}:${l.refId}:${l.subscriptionMonths ?? 0}`;

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      open: false,
      checkout: false,
      contact: false,
      pulse: 0,
      add: (line) => {
        const key = lineKey(line);
        const existing = get().lines.find((l) => l.key === key);
        const lines = existing
          ? get().lines.map((l) => (l.key === key ? { ...l, qty: Math.min(20, l.qty + line.qty) } : l))
          : [...get().lines, { ...line, key }];
        set({ lines, pulse: get().pulse + 1 });
      },
      setQty: (key, qty) =>
        set({ lines: get().lines.map((l) => (l.key === key ? { ...l, qty: Math.max(1, Math.min(20, qty)) } : l)) }),
      remove: (key) => set({ lines: get().lines.filter((l) => l.key !== key) }),
      clear: () => set({ lines: [] }),
      setOpen: (open) => set({ open }),
      setCheckout: (checkout) => set({ checkout, open: false }),
      setContact: (contact) => set({ contact }),
    }),
    {
      name: "aamora-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ lines: s.lines }),
    },
  ),
);
