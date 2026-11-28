// Provider-independent gateway webhook. Marks an order PAID only if the HMAC-SHA256 signature
// (header x-signature, hex) over the raw body matches GATEWAY_WEBHOOK_SECRET. Without the secret the endpoint is disabled.
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { one, run, tx, notify, audit } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const secret = process.env.GATEWAY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Gateway webhooks are not configured" }, { status: 501 });
  const raw = await req.text(); const sig = req.headers.get("x-signature") || "";
  const exp = crypto.createHmac("sha256", secret).update(raw).digest("hex");
  const a = Buffer.from(sig), b = Buffer.from(exp);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return NextResponse.json({ error: "Bad signature" }, { status: 401 });
  let ev: any; try { ev = JSON.parse(raw); } catch { return NextResponse.json({ error: "Bad JSON" }, { status: 400 }); }
  const o = one("SELECT * FROM orders WHERE reference=? AND payment_method='gateway'", String(ev.order_reference || ""));
  if (!o) return NextResponse.json({ error: "Unknown order" }, { status: 404 });
  if (ev.status === "succeeded" && Number(ev.amount_cents) === o.total_cents) {
    tx(() => { run("UPDATE payments SET status='confirmed', gateway_reference=? WHERE order_id=?", String(ev.gateway_reference || ""), o.id); run("UPDATE orders SET payment_status='paid', status=CASE WHEN status='pending' THEN 'confirmed' ELSE status END WHERE id=?", o.id); });
    notify(o.user_id, "Payment confirmed by the payment provider", o.reference, "/dashboard/owner"); audit(null, "webhook.paid", o.reference);
  } else if (ev.status === "failed") { run("UPDATE payments SET status='failed' WHERE order_id=?", o.id); run("UPDATE orders SET payment_status='failed' WHERE id=?", o.id); }
  return NextResponse.json({ ok: true });
}
