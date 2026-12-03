"use client";
import { useEffect } from "react";
import { useExperience } from "@/lib/store";
import { sceneIndexAt } from "@/lib/scenes";

/**
 * Procedural soundscape (Web Audio, zero audio files):
 *  • orchard wind — filtered noise with slow gusts
 *  • birdsong — randomly scheduled FM chirps
 *  • water — band-passed noise for washing & pouring scenes
 *  • a warm drone that swells for the showcase & finale
 * Volumes cross-fade with the active chapter. Opt-in only (autoplay policy).
 */
export function AudioEngine() {
  const enabled = useExperience((s) => s.audio);

  useEffect(() => {
    if (!enabled) return;
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 1.5);
    master.connect(ctx.destination);

    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02; // brown-ish noise
      data[i] = last * 3.5;
    }
    const noise = (freq: number, q: number) => {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = freq;
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(f).connect(g).connect(master);
      src.start();
      return { g, f, src };
    };
    const wind = noise(420, 0.6);
    const water = noise(1800, 0.9);
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.12;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain).connect(wind.f.frequency);
    lfo.start();

    const drone = ctx.createGain();
    drone.gain.value = 0;
    drone.connect(master);
    const oscs = [110, 164.8, 220.5].map((f) => {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = 0.05;
      o.connect(g).connect(drone);
      o.start();
      return o;
    });

    let birds = 0;
    const chirp = () => {
      if (birds < 0.05) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const base = 2400 + Math.random() * 2200;
      o.frequency.setValueAtTime(base, t);
      o.frequency.exponentialRampToValueAtTime(base * (1.3 + Math.random() * 0.5), t + 0.08);
      o.frequency.exponentialRampToValueAtTime(base * 0.9, t + 0.16);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.05 * birds, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + 0.25);
    };
    let chirpTimer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      chirp();
      if (Math.random() < 0.5) setTimeout(chirp, 120);
      chirpTimer = setTimeout(schedule, 400 + Math.random() * 2200);
    };
    schedule();

    const MIX: Record<number, [number, number, number, number]> = {
      // [wind, birds, water, drone]
      0: [0.5, 1, 0, 0], 1: [0.45, 0.9, 0, 0], 2: [0.1, 0.1, 0.5, 0.05], 3: [0.05, 0, 0.05, 0.12],
      4: [0.1, 0, 0, 0.25], 5: [0, 0, 0.18, 0.2], 6: [0, 0, 0.05, 0.25], 7: [0, 0, 0.08, 0.25],
      8: [0, 0, 0, 0.45], 9: [0, 0, 0, 0.35], 10: [0.1, 0.2, 0, 0.35], 11: [0.25, 0.6, 0, 0.5],
    };
    const unsub = useExperience.subscribe((s) => {
      const [w, b, wa, d] = MIX[sceneIndexAt(s.progress)];
      const t = ctx.currentTime;
      wind.g.gain.setTargetAtTime(w * 0.6, t, 0.6);
      water.g.gain.setTargetAtTime(wa * 0.6, t, 0.4);
      drone.gain.setTargetAtTime(d, t, 0.8);
      birds = b;
    });
    useExperience.setState({ progress: useExperience.getState().progress });

    return () => {
      unsub();
      clearTimeout(chirpTimer);
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
      setTimeout(() => {
        oscs.forEach((o) => o.stop());
        ctx.close();
      }, 600);
    };
  }, [enabled]);

  return null;
}
