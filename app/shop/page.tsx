import Link from "next/link";
import { q } from "@/lib/db";
import { getLocale } from "@/lib/i18n";
import { money } from "@/lib/util";
import { rating } from "@/lib/queries";
import { Thumb, EMOJI, Demo, Stars, Empty } from "@/components/ui";
export default function Shop({ searchParams }: { searchParams: { q?: string; cat?: string; sort?: string; max?: string } }) {
  const l = getLocale(); const ar = l === "ar"; const p: any[] = [];
  let sql = "SELECT p.*, c.slug cslug, b.verified FROM products p LEFT JOIN categories c ON c.id=p.category_id JOIN businesses b ON b.id=p.shop_id WHERE p.active=1 AND b.verified=1";
  if (searchParams.q) { sql += " AND (p.name LIKE ? OR p.name_ar LIKE ?)"; p.push(`%${searchParams.q}%`, `%${searchParams.q}%`); } if (searchParams.cat) { sql += " AND c.slug=?"; p.push(searchParams.cat); } if (searchParams.max) { sql += " AND p.price_cents<=?"; p.push(Math.round(Number(searchParams.max) * 100)); }
  sql += searchParams.sort === "price_asc" ? " ORDER BY p.price_cents" : searchParams.sort === "price_desc" ? " ORDER BY p.price_cents DESC" : " ORDER BY p.id DESC";
  const rows = q(sql, ...p); const cats = q("SELECT * FROM categories ORDER BY id");
  return (<div className="space-y-6"><h1>{ar ? "المتجر" : "Pet shop"}</h1>
    <form className="card grid sm:grid-cols-5 gap-3"><input name="q" placeholder={ar ? "ابحث" : "Search products"} defaultValue={searchParams.q} className="input" /><select name="cat" defaultValue={searchParams.cat || ""} className="input"><option value="">{ar ? "كل الفئات" : "All categories"}</option>{cats.map((c: any) => <option key={c.id} value={c.slug}>{ar && c.name_ar ? c.name_ar : c.name}</option>)}</select><input name="max" type="number" placeholder={ar ? "أقصى سعر" : "Max price"} defaultValue={searchParams.max} className="input" /><select name="sort" defaultValue={searchParams.sort || ""} className="input"><option value="">{ar ? "الأحدث" : "Newest"}</option><option value="price_asc">{ar ? "الأرخص" : "Price: low to high"}</option><option value="price_desc">{ar ? "الأغلى" : "Price: high to low"}</option></select><button className="btn">{ar ? "تطبيق" : "Apply"}</button></form>
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">{rows.map((x: any) => { const r = rating("product", x.id); return <Link key={x.id} href={`/shop/${x.id}`} className="card hover:-translate-y-1 transition"><Thumb photo={x.photo} emoji={EMOJI[x.cslug] || "🛍️"} className="h-32" /><div className="mt-2 font-semibold">{ar && x.name_ar ? x.name_ar : x.name} <Demo is={x.is_demo} ar={ar} /></div><Stars n={r.avg} /><div className="font-bold text-brand-700">{money(x.price_cents)}</div>{x.stock < 1 && <span className="badge badge-warn">{ar ? "نفد" : "Out of stock"}</span>}</Link>; })}</div>
    {!rows.length && <Empty>{ar ? "لا منتجات." : "No products found."}</Empty>}</div>);
}
