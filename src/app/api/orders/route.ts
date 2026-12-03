import { NextResponse } from "next/server";
import { priceCart, type CartLine } from "@/lib/products";
import { db, type Customer } from "@/lib/db";
import { clientIp, isEmail, isStr, rateLimit } from "@/lib/validate";

/**
 * Creates an order. Prices are ALWAYS recomputed server-side from the catalog;
 * the client only sends ids + quantities. Payment: for "upi" the order is
 * created as PENDING_PAYMENT — plug in Razorpay/Stripe by creating a payment
 * intent here and confirming via webhook.
 */
export async function POST(req: Request) {
  if (!rateLimit(`order:${clientIp(req)}`, 8)) return NextResponse.json({ error: "Too many requests, please wait a minute." }, { status: 429 });

  let body: { customer?: Record<string, unknown>; lines?: unknown[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const c = body.customer ?? {};
  const fields = ["name", "phone", "address", "city", "postcode", "country"] as const;
  if (!isEmail(c.email) || fields.some((f) => !isStr(c[f], 2, 300))) {
    return NextResponse.json({ error: "Please complete all delivery details." }, { status: 400 });
  }
  const lines: CartLine[] = (Array.isArray(body.lines) ? body.lines : [])
    .slice(0, 30)
    .filter((l): l is CartLine => {
      const x = l as CartLine;
      return (x?.kind === "variant" || x?.kind === "combo") && isStr(x.refId, 1, 60) && Number.isFinite(x.qty);
    })
    .map((l) => ({
      key: `${l.kind}:${l.refId}`,
      kind: l.kind,
      refId: l.refId,
      qty: l.qty,
      subscriptionMonths: [1, 2, 3].includes(Number(l.subscriptionMonths)) ? Number(l.subscriptionMonths) : undefined,
    }));
  const priced = priceCart(lines);
  if (!priced.lines.length) return NextResponse.json({ error: "Your basket is empty." }, { status: 400 });

  const customer = Object.fromEntries(["email", ...fields].map((k) => [k, String(c[k]).trim()])) as unknown as Customer;
  const payment = c.payment === "cod" ? "cod" : "upi";
  const order = await db.createOrder({
    status: payment === "cod" ? "CONFIRMED" : "PENDING_PAYMENT",
    paymentMethod: payment,
    customer,
    lines: priced.lines,
    subtotal: priced.subtotal,
    shipping: priced.shipping,
    total: priced.total,
    subscriptions: priced.lines.filter((l) => l.subscriptionMonths).map((l) => ({ refId: l.refId, months: l.subscriptionMonths! })),
  });

  return NextResponse.json({ orderId: order.number, total: order.total, status: order.status }, { status: 201 });
}
