import Link from "next/link";
import { q } from "@/lib/db";
import { getLocale } from "@/lib/i18n";
import { SPECIES } from "@/lib/util";
import { Thumb, EMOJI, Demo, Verified, Empty } from "@/components/ui";
export default function Adopt({ searchParams }: { searchParams: { species?: string; city?: string; vaccinated?: string } }) {
  const l = getLocale(); const ar = l === "ar"; const p: any[] = [];
  let sql = "SELECT l.*, b.name sname, b.verified FROM adoption_listings l JOIN businesses b ON b.id=l.shelter_id WHERE l.moderation='approved' AND l.status='available' AND b.verified=1";
  if (searchParams.species) { sql += " AND l.species=?"; p.push(searchParams.species); } if (searchParams.city) { sql += " AND l.city LIKE ?"; p.push(`%${searchParams.city}%`); } if (searchParams.vaccinated) sql += " AND l.vaccinated=1";
  const rows = q(sql + " ORDER BY l.id DESC", ...p);
  return (<div className="space-y-6"><h1>{ar ? "التبني" : "Adopt"}</h1><p className="text-gray-600 text-sm">{ar ? "تظهر هنا الإعلانات التي راجعها المشرف من مآوٍ موثّقة فقط." : "Only listings approved by moderators from verified shelters appear here."}</p>
    <form className="card grid sm:grid-cols-4 gap-3 items-end"><select name="species" defaultValue={searchParams.species || ""} className="input"><option value="">{ar ? "كل الأنواع" : "All species"}</option>{SPECIES.map((s) => <option key={s}>{s}</option>)}</select><input name="city" placeholder={ar ? "المدينة" : "City"} defaultValue={searchParams.city} className="input" /><label className="text-sm flex gap-2"><input type="checkbox" name="vaccinated" value="1" defaultChecked={!!searchParams.vaccinated} /> {ar ? "مُطعَّم" : "Vaccinated"}</label><button className="btn">{ar ? "بحث" : "Filter"}</button></form>
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{rows.map((a: any) => <Link key={a.id} href={`/adopt/${a.id}`} className="card hover:-translate-y-1 transition"><Thumb photo={a.photo} emoji={EMOJI[a.species] || "🐾"} /><div className="mt-2 flex gap-2 items-center"><b>{a.name}</b><Demo is={a.is_demo} ar={ar} /></div><div className="text-sm text-gray-600">{a.species} · {a.breed} · {a.age_months ? a.age_months + (ar ? " شهر" : " mo") : ""} · {a.city}</div><div className="text-xs mt-1">{a.sname} <Verified v={a.verified} ar={ar} /></div></Link>)}</div>
    {!rows.length && <Empty>{ar ? "لا توجد حيوانات متاحة." : "No animals match."}</Empty>}</div>);
}
