import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { getLocale } from "@/lib/i18n";
import { currentUser } from "@/lib/auth";
import { money } from "@/lib/util";
import { Thumb, EMOJI, Demo, Verified } from "@/components/ui";
import AddToCart from "@/components/AddToCart";
import Reviews from "@/components/Reviews";
import { ActButton } from "@/components/Client";
export default function Product({ params }: { params: { id: string } }) {
  const l = getLocale(); const ar = l === "ar"; const p = one("SELECT p.*, c.slug cslug, b.name sname, b.verified FROM products p LEFT JOIN categories c ON c.id=p.category_id JOIN businesses b ON b.id=p.shop_id WHERE p.id=? AND p.active=1", Number(params.id)); if (!p) notFound();
  const u = currentUser(); const fav = u ? one("SELECT 1 x FROM favorites WHERE user_id=? AND target_type='product' AND target_id=?", u.id, p.id) : null;
  return (<div className="space-y-8"><div className="grid md:grid-cols-2 gap-8"><Thumb photo={p.photo} emoji={EMOJI[p.cslug] || "🛍️"} className="h-72" /><div className="space-y-3"><div className="flex gap-2 items-center"><h1>{ar && p.name_ar ? p.name_ar : p.name}</h1><Demo is={p.is_demo} ar={ar} /></div><p className="text-2xl font-bold text-brand-700">{money(p.price_cents)}</p><p>{p.description}</p><p className="text-sm">{p.stock > 0 ? `${p.stock} ${ar ? "متوفر" : "in stock"}` : ""} · {p.sname} <Verified v={p.verified} ar={ar} /></p>
    {u?.role !== "owner" && u ? <p className="text-sm text-gray-500">{ar ? "الشراء لحسابات أصحاب الحيوانات فقط." : "Buying is for pet-owner accounts."}</p> : <AddToCart id={p.id} stock={p.stock} ar={ar} signedIn={!!u} />}
    {u?.role === "owner" && <ActButton action="favorite.toggle" body={{ target_type: "product", target_id: p.id }} label={fav ? "♥" : "♡ " + (ar ? "حفظ" : "Save")} />}</div></div><Reviews type="product" id={p.id} ar={ar} /></div>);
}
