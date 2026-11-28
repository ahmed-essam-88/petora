"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { act } from "./Client";
export default function AddToCart({ id, stock, ar, signedIn }: { id: number; stock: number; ar: boolean; signedIn: boolean }) {
  const [q, setQ] = useState(1); const [msg, setMsg] = useState(""); const r = useRouter();
  if (!signedIn) return <a className="btn-sm" href="/login">{ar ? "سجّل الدخول للشراء" : "Sign in to buy"}</a>;
  if (stock < 1) return <span className="badge badge-warn">{ar ? "نفد المخزون" : "Out of stock"}</span>;
  return <div className="flex items-center gap-2"><input type="number" min={1} max={stock} value={q} onChange={(e) => setQ(Number(e.target.value))} className="input !w-20 !mt-0" aria-label="Qty" /><button className="btn" onClick={async () => { try { await act("cart.set", { product_id: id, qty: q }); setMsg(ar ? "أُضيف للسلة" : "Added to cart"); r.refresh(); } catch (e: any) { setMsg(e.message); } }}>{ar ? "أضف للسلة" : "Add to cart"}</button><span className="text-xs">{msg}</span></div>;
}
