import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        mango: "#FFC107",
        chilli: "#C62828",
        leaf: "#1B5E20",
        gold: "#FFB300",
        ivory: "#FFF8E1",
        ink: "#120a05",
      },
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      letterSpacing: { cinematic: "0.32em" },
    },
  },
  plugins: [],
} satisfies Config;
