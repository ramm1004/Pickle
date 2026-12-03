/**
 * Product catalog. In production this is served from the database (see
 * prisma/schema.prisma); the API routes and UI both read from this single
 * source so prices can never be tampered with client-side.
 */
export type Currency = "INR";

export interface Variant {
  id: string;
  label: string;
  grams: number;
  price: number; // in rupees
  compareAt?: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  heat: 1 | 2 | 3 | 4 | 5;
  accent: string;
  description: string;
  notes: string[];
  variants: Variant[];
  rating: number;
  reviews: number;
}

export interface Combo {
  id: string;
  name: string;
  description: string;
  items: { productId: string; variantId: string; qty: number }[];
  price: number;
  compareAt: number;
  badge?: string;
}

export const CURRENCY: Currency = "INR";
export const FREE_SHIPPING_THRESHOLD = 999;
export const SHIPPING_FEE = 79;
export const SUBSCRIPTION_DISCOUNT = 0.15;
export const SUBSCRIPTION_INTERVALS = [
  { months: 1, label: "Every month" },
  { months: 2, label: "Every 2 months" },
  { months: 3, label: "Every 3 months" },
] as const;

export const PRODUCTS: Product[] = [
  {
    id: "heritage",
    slug: "heritage-mango-pickle",
    name: "Heritage Aam Achaar",
    subtitle: "The original 1962 family recipe",
    heat: 3,
    accent: "#FFB300",
    description: "Raw Rajapuri mango, cold-pressed mustard oil, fennel, nigella and hand-pounded chilli. Tangy, bold and perfectly balanced.",
    notes: ["Tangy", "Mustard-forward", "Crunchy"],
    variants: [
      { id: "heritage-250", label: "250 g", grams: 250, price: 249, compareAt: 299 },
      { id: "heritage-500", label: "500 g", grams: 500, price: 449, compareAt: 549 },
      { id: "heritage-1000", label: "1 kg", grams: 1000, price: 849, compareAt: 999 },
    ],
    rating: 4.9,
    reviews: 12840,
  },
  {
    id: "avakaya",
    slug: "fiery-avakaya",
    name: "Fiery Avakaya",
    subtitle: "Andhra-style, sesame & garlic",
    heat: 5,
    accent: "#C62828",
    description: "Whole-piece Avakaya with Guntur chilli, garlic pods and sesame oil. For those who like their pickle loud.",
    notes: ["Very hot", "Garlicky", "Robust"],
    variants: [
      { id: "avakaya-250", label: "250 g", grams: 250, price: 279 },
      { id: "avakaya-500", label: "500 g", grams: 500, price: 499, compareAt: 579 },
    ],
    rating: 4.8,
    reviews: 7215,
  },
  {
    id: "chunda",
    slug: "sweet-mango-chunda",
    name: "Sun-Cooked Chunda",
    subtitle: "Gujarati sweet & spicy relish",
    heat: 2,
    accent: "#FFC107",
    description: "Grated mango slow-cooked in the sun with jaggery, cumin and Kashmiri chilli. Sweet heat, made for thepla.",
    notes: ["Sweet", "Mild heat", "Jammy"],
    variants: [
      { id: "chunda-250", label: "250 g", grams: 250, price: 229 },
      { id: "chunda-500", label: "500 g", grams: 500, price: 419 },
    ],
    rating: 4.9,
    reviews: 5390,
  },
];

export const COMBOS: Combo[] = [
  {
    id: "trio",
    name: "Tasting Trio",
    description: "All three signatures in 250 g jars — the perfect introduction.",
    items: [
      { productId: "heritage", variantId: "heritage-250", qty: 1 },
      { productId: "avakaya", variantId: "avakaya-250", qty: 1 },
      { productId: "chunda", variantId: "chunda-250", qty: 1 },
    ],
    price: 649,
    compareAt: 757,
    badge: "Bestseller",
  },
  {
    id: "family",
    name: "Family Feast",
    description: "Three 500 g Heritage jars for a season of meals.",
    items: [{ productId: "heritage", variantId: "heritage-500", qty: 3 }],
    price: 1199,
    compareAt: 1347,
    badge: "Save 11%",
  },
  {
    id: "gift",
    name: "Heirloom Gift Box",
    description: "Heritage + Chunda 500 g in a hand-block-printed cloth box.",
    items: [
      { productId: "heritage", variantId: "heritage-500", qty: 1 },
      { productId: "chunda", variantId: "chunda-500", qty: 1 },
    ],
    price: 899,
    compareAt: 968,
    badge: "Giftable",
  },
];

export const findProduct = (id: string) => PRODUCTS.find((p) => p.id === id);
export const findVariant = (variantId: string) => {
  for (const p of PRODUCTS) {
    const v = p.variants.find((x) => x.id === variantId);
    if (v) return { product: p, variant: v };
  }
  return undefined;
};
export const findCombo = (id: string) => COMBOS.find((c) => c.id === id);

export const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

/** A line item in the cart — either a single variant or a combo pack. */
export interface CartLine {
  key: string;
  kind: "variant" | "combo";
  refId: string; // variantId or comboId
  qty: number;
  subscriptionMonths?: number;
}

export interface PricedLine extends CartLine {
  name: string;
  detail: string;
  unitPrice: number;
  lineTotal: number;
}

/** Pure pricing function used by BOTH the client cart and the server order API. */
export function priceCart(lines: CartLine[]) {
  const priced: PricedLine[] = [];
  for (const line of lines) {
    const qty = Math.max(1, Math.min(20, Math.floor(line.qty)));
    let name: string;
    let detail: string;
    let base: number;
    if (line.kind === "combo") {
      const combo = findCombo(line.refId);
      if (!combo) continue;
      name = combo.name;
      detail = "Combo pack";
      base = combo.price;
    } else {
      const found = findVariant(line.refId);
      if (!found) continue;
      name = found.product.name;
      detail = found.variant.label;
      base = found.variant.price;
    }
    const sub = line.subscriptionMonths && line.subscriptionMonths > 0;
    const unitPrice = Math.round(sub ? base * (1 - SUBSCRIPTION_DISCOUNT) : base);
    if (sub) detail += ` · every ${line.subscriptionMonths} mo`;
    priced.push({ ...line, qty, name, detail, unitPrice, lineTotal: unitPrice * qty });
  }
  const subtotal = priced.reduce((s, l) => s + l.lineTotal, 0);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  return { lines: priced, subtotal, shipping, total: subtotal + shipping };
}
