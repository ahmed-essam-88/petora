import Link from "next/link";
import { q } from "@/lib/db";
import { getLocale } from "@/lib/i18n";
import { SERVICE_TYPES, money } from "@/lib/util";
import { rating } from "@/lib/queries";
import { EMOJI, Demo, Verified, Stars, Empty } from "@/components/ui";
export default function Services({ searchParams }: { searchParams: { type?: string; city?: string } }) {
  const l = getLocale(); const ar = l === "ar"; const p: any[] = [];
  let sql = "SELECT s.*, b.name bname, b.city, b.verified FROM services s JOIN businesses b ON b.id=s.provider_id WHERE s.active=1 AND b.verified=1"; if (searchParams.type) { sql += " AND s.type=?"; p.push(searchParams.type); } if (searchParams.city) { sql += " AND b.city LIKE ?"; p.push(`%${searchParams.city}%`); }
  const rows = q(sql, ...p);
  return (<div className="space-y-6"><h1>{ar ? "خدمات الحيوانات" : "Pet services"}</h1><form className="card grid sm:grid-cols-3 gap-3"><select name="type" defaultValue={searchParams.type || ""} className="input"><option value="">{ar ? "كل الخدمات" : "All services"}</option>{SERVICE_TYPES.map((s) => <option key={s}>{s}</option>)}</select><input name="city" placeholder={ar ? "المدينة" : "City"} defaultValue={searchParams.city} className="input" /><button className="btn">{ar ? "بحث" : "Search"}</button></form>
    <div className="grid md:grid-cols-2 gap-4">{rows.map((s: any) => { const r = rating("service", s.id); return <Link key={s.id} href={`/services/${s.id}`} className="card hover:-translate-y-1 transition"><div className="text-3xl">{EMOJI[s.type]}</div><b>{s.title}</b> <Demo is={s.is_demo} ar={ar} /><div className="text-sm text-gray-600">{s.bname} · {s.city} <Verified v={s.verified} ar={ar} /></div><Stars n={r.avg} /><div className="font-bold text-brand-700">{money(s.price_cents)}</div></Link>; })}</div>{!rows.length && <Empty>{ar ? "لا خدمات." : "No services found."}</Empty>}</div>);
}
