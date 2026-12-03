import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { clientIp, isEmail, isStr, rateLimit } from "@/lib/validate";

export async function POST(req: Request) {
  if (!rateLimit(`contact:${clientIp(req)}`, 5)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (!isStr(body.name, 2, 120) || !isEmail(body.email) || !isStr(body.message, 5, 4000)) {
    return NextResponse.json({ error: "Please fill in all fields." }, { status: 400 });
  }
  await db.createContact({ name: String(body.name).trim(), email: String(body.email).trim(), message: String(body.message).trim() });
  return NextResponse.json({ ok: true }, { status: 201 });
}
