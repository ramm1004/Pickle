import { NextResponse } from "next/server";
import { COMBOS, PRODUCTS, SUBSCRIPTION_DISCOUNT, SUBSCRIPTION_INTERVALS } from "@/lib/products";

export const revalidate = 3600;

/** Public catalog (cached for an hour at the edge). */
export function GET() {
  return NextResponse.json({ products: PRODUCTS, combos: COMBOS, subscription: { discount: SUBSCRIPTION_DISCOUNT, intervals: SUBSCRIPTION_INTERVALS } });
}
