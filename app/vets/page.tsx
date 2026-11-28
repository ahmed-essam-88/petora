import Link from "next/link";
import dynamic from "next/dynamic";
import { q } from "@/lib/db";
import { getLocale } from "@/lib/i18n";
import { rating } from "@/lib/queries";
import { Demo, Verified, Stars, Empty } from "@/components/ui";
const MapView = dynamic(() => import("@/components/MapView"), { ssr: false });
export default function Vets({ searchParams }: { searchParams: { q?: string; city?: string; spec?: string } }) {
  const l = getLocale(); const ar = l === "ar";
  const like = `%${searchParams.q || ""}%`;
  let rows = q(`SELECT DISTINCT b.* FROM businesses b LEFT JOIN doctors d ON d.clinic_id=b.id WHERE b.kind='clinic' AND b.verified=1 AND (b.name LIKE ? OR b.name_ar LIKE ?) ${searchParams.city ? "AND b.city=?" : ""} ${searchParams.spec ? "AND d.specialization LIKE ?" : ""} ORDER BY b.name`, ...[like, like, ...(searchParams.city ? [searchParams.city] : []), ...(searchParams.spec ? [`%${searchParams.spec}%`] : [])]);
  const cities = q("SELECT DISTINCT city FROM businesses WHERE kind='clinic' AND verified=1 AND city IS NOT NULL").map((c: any) => c.city);
  return (<div className="space-y-6"><h1>{ar ? "دليل الأطباء البيطريين" : "Veterinary directory"}</h1>
    <form className="card grid sm:grid-cols-4 gap-3"><input name="q" defaultValue={searchParams.q} placeholder={ar ? "اسم العيادة" : "Clinic name"} className="input" /><select name="city" defaultValue={searchParams.city || ""} className="input"><option value="">{ar ? "كل المدن" : "All cities"}</option>{cities.map((c: string) => <option key={c}>{c}</option>)}</select><input name="spec" defaultValue={searchParams.spec} placeholder={ar ? "التخصص" : "Specialization"} className="input" /><button className="btn">{ar ? "بحث" : "Search"}</button></form>
    <MapView points={rows.filter((r: any) => r.lat).map((r: any) => ({ lat: r.lat, lng: r.lng, label: ar && r.name_ar ? r.name_ar : r.name, href: `/vets/${r.id}` }))} />
    <div className="grid md:grid-cols-2 gap-4">{rows.map((c: any) => { const r = rating("clinic", c.id); return (<Link key={c.id} href={`/vets/${c.id}`} className="card hover:-translate-y-1 transition"><div className="flex gap-2 items-center"><h2>{ar && c.name_ar ? c.name_ar : c.name}</h2><Demo is={c.is_demo} ar={ar} /><Verified v={c.verified} ar={ar} /></div><p className="text-sm text-gray-600">{c.address} · {c.city}</p><Stars n={r.avg} /> <span className="text-xs text-gray-500">({r.count})</span></Link>); })}</div>
    {!rows.length && <Empty>{ar ? "لا توجد عيادات مطابقة." : "No matching verified clinics."}</Empty>}</div>);
}
