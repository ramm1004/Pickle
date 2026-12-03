"use client";
import { SCENES, type SceneCopy } from "@/lib/scenes";
import { scrollToScene } from "@/lib/scroll";
import { useCart, useExperience } from "@/lib/store";
import { BRAND } from "@/lib/brand";
import { SplitWords } from "./SplitWords";
import { ShopPanel } from "./ShopPanel";
import { Testimonials } from "./Testimonials";

const ALIGN: Record<SceneCopy["align"], string> = {
  center: "items-center justify-center text-center",
  left: "items-center justify-start text-left",
  right: "items-center justify-end text-left",
  bottom: "items-end justify-center text-center pb-24 md:pb-20",
};

/**
 * The scrollable story. Each chapter is a tall section whose content is
 * sticky; GSAP (see useScrollDirector) scrubs the copy in and out while the
 * WebGL camera flies through the matching 3D station behind it.
 */
export function Chapters() {
  return (
    <main id="story" className="relative z-10">
      {SCENES.map((s) => (
        <section key={s.id} id={s.id} data-chapter={s.id} aria-labelledby={`${s.id}-title`} className="pointer-events-none relative" style={{ height: `${s.length * 100}svh` }}>
          <div className={`sticky top-0 flex h-[100svh] w-full px-5 md:px-16 ${ALIGN[s.align]}`}>{renderChapter(s)}</div>
        </section>
      ))}
    </main>
  );
}

function renderChapter(s: SceneCopy) {
  switch (s.id) {
    case "orchard":
      return <Hero s={s} />;
    case "showcase":
      return <ShowcaseCopy s={s} />;
    case "shop":
      return (
        <div className="flex h-full w-full items-end justify-center pb-6 md:items-center md:justify-end md:pb-0 md:pr-10 md:pt-20">
          <div className="max-h-[62svh] w-full max-w-[470px] overflow-y-auto rounded-[28px] md:max-h-[calc(100svh-7rem)]">
            <h2 id="shop-title" className="sr-only">
              Shop {BRAND.name}
            </h2>
            <ShopPanel />
          </div>
        </div>
      );
    case "stories":
      return (
        <div className="flex h-full w-full items-center pt-20 md:pt-16">
          <h2 id="stories-title" className="sr-only">
            Customer stories
          </h2>
          <Testimonials />
        </div>
      );
    case "finale":
      return <FinalCTA s={s} />;
    default:
      return <ChapterCopy s={s} />;
  }
}

function Hero({ s }: { s: SceneCopy }) {
  return (
    <div className="max-w-5xl" data-hero>
      <p className="kicker text-cinema" data-reveal>
        {BRAND.name} · Since {BRAND.founded}
      </p>
      <h1 id="orchard-title" className="mt-5 font-display text-[clamp(2.6rem,7vw,6.5rem)] font-semibold leading-[0.95] text-ivory text-cinema">
        <SplitWords text={s.title} />
      </h1>
      <p className="mx-auto mt-6 max-w-xl text-base text-ivory/90 text-cinema md:text-lg" data-reveal>
        {s.body}
      </p>
      <div className="mt-9 flex flex-wrap justify-center gap-3" data-reveal>
        <button onClick={() => scrollToScene("harvest", 0.3)} className="btn-primary pointer-events-auto">
          Experience the Journey
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 5v14M5 12l7 7 7-7" />
          </svg>
        </button>
        <button onClick={() => scrollToScene("shop", 0.2)} className="btn-ghost pointer-events-auto">
          Shop now
        </button>
      </div>
      <div className="absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-[10px] uppercase tracking-cinematic text-ivory/80" data-scroll-hint>
        Scroll
        <span className="relative h-10 w-[1px] overflow-hidden bg-white/25">
          <span className="absolute inset-x-0 top-0 h-1/2 animate-[scrollhint_1.8s_ease-in-out_infinite] bg-gold" />
        </span>
      </div>
      <style>{`@keyframes scrollhint{0%{transform:translateY(-100%)}100%{transform:translateY(200%)}}`}</style>
    </div>
  );
}

function ChapterCopy({ s }: { s: SceneCopy }) {
  return (
    <article className="max-w-md rounded-3xl p-6 md:max-w-lg md:p-8 glass" data-reveal-card>
      <p className="kicker" data-reveal>
        {s.chapter}
      </p>
      <h2 id={`${s.id}-title`} className="mt-3 font-display text-4xl leading-[1.02] text-ivory md:text-5xl">
        <SplitWords text={s.title} />
      </h2>
      <p className="mt-4 text-[15px] leading-relaxed text-ivory/80" data-reveal>
        {s.body}
      </p>
    </article>
  );
}

function ShowcaseCopy({ s }: { s: SceneCopy }) {
  const inspect = useExperience((st) => st.inspect);
  const setInspect = useExperience((st) => st.setInspect);
  const toggle = () => {
    const next = !inspect;
    setInspect(next);
    document.documentElement.style.overflow = next ? "hidden" : "";
  };
  return (
    <div className="flex flex-col items-center">
      <div className={`transition-opacity duration-500 ${inspect ? "opacity-0" : "opacity-100"}`}>
        <p className="kicker text-cinema" data-reveal>
          {s.chapter}
        </p>
        <h2 id="showcase-title" className="mt-3 font-display text-4xl text-ivory text-cinema md:text-6xl">
          <SplitWords text={s.title} />
        </h2>
        <p className="mt-3 text-sm text-ivory/70" data-reveal>
          {s.body}
        </p>
      </div>
      <div className="mt-6 flex gap-3" data-reveal>
        <button onClick={toggle} className={`${inspect ? "btn-primary" : "btn-ghost"} pointer-events-auto`} aria-pressed={inspect}>
          {inspect ? "Exit inspect mode" : "Inspect the jar in 3D"}
        </button>
        {!inspect && (
          <button onClick={() => scrollToScene("shop", 0.2)} className="btn-primary pointer-events-auto">
            Shop this jar
          </button>
        )}
      </div>
    </div>
  );
}

function FinalCTA({ s }: { s: SceneCopy }) {
  const setContact = useCart((st) => st.setContact);
  const setOpen = useCart((st) => st.setOpen);
  return (
    <div className="flex h-full w-full flex-col items-center justify-between pb-6 pt-24 text-center md:pt-28">
      <div />
      <div className="mt-[34svh] md:mt-[40svh]">
        <h2 id="finale-title" className="font-display text-[clamp(2.2rem,6vw,5.5rem)] font-semibold leading-none text-ivory text-cinema">
          <SplitWords text={s.title} />
        </h2>
        <div className="mt-8 flex flex-wrap justify-center gap-3" data-reveal>
          <button onClick={() => scrollToScene("shop", 0.2)} className="btn-primary pointer-events-auto">
            Shop Now
          </button>
          <button onClick={() => setOpen(true)} className="btn-ghost pointer-events-auto">
            Explore Products
          </button>
          <button onClick={() => setContact(true)} className="btn-ghost pointer-events-auto">
            Contact Us
          </button>
        </div>
      </div>
      <footer className="pointer-events-auto mt-10 flex w-full flex-col items-center justify-between gap-2 border-t border-white/10 pt-4 text-[11px] text-ivory/50 md:flex-row" data-reveal>
        <span>
          © {new Date().getFullYear()} {BRAND.name} Foods · Handcrafted in Ratnagiri, India
        </span>
        <span className="flex gap-4">
          <a href={`mailto:${BRAND.email}`} className="hover:text-gold">
            {BRAND.email}
          </a>
          <a href="#shop" className="hover:text-gold">
            Shipping & returns
          </a>
          <a href="#stories" className="hover:text-gold">
            Reviews
          </a>
        </span>
      </footer>
    </div>
  );
}
