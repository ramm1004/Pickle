import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { BRAND } from "@/lib/brand";
import "./globals.css";

// Self-hosted variable fonts (Cormorant Garamond & Manrope, SIL OFL): no
// third-party requests, no layout shift, works offline / behind proxies.
const display = localFont({
  src: [
    { path: "./fonts/CormorantGaramond.woff2", weight: "500 700", style: "normal" },
    { path: "./fonts/CormorantGaramond-Italic.woff2", weight: "500 700", style: "italic" },
  ],
  variable: "--font-display",
  display: "swap",
  fallback: ["Georgia", "serif"],
});
const sans = localFont({ src: "./fonts/Manrope.woff2", weight: "200 800", variable: "--font-sans", display: "swap", fallback: ["system-ui", "sans-serif"] });

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.domain),
  title: {
    default: `${BRAND.name} — ${BRAND.tagline} | Handcrafted Indian Aam ka Achaar`,
    template: `%s | ${BRAND.name}`,
  },
  description: BRAND.description,
  keywords: [
    "mango pickle", "aam ka achaar", "avakaya", "Indian pickle online", "homemade mango pickle",
    "mustard oil pickle", "traditional pickle", "buy pickle online India", "mango chunda", BRAND.name,
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: BRAND.domain,
    siteName: BRAND.name,
    title: `${BRAND.name} — From Nature's Finest Mangoes to Your Dining Table`,
    description: BRAND.description,
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description: BRAND.description,
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  category: "food",
};

export const viewport: Viewport = {
  themeColor: "#120a05",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
