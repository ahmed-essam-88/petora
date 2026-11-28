import { notFound } from "next/navigation";
import dynamic from "next/dynamic";
import { one, q } from "@/lib/db";
import { getLocale } from "@/lib/i18n";
import { currentUser } from "@/lib/auth";
import { myPets } from "@/lib/queries";
import { Demo, Verified, fmt } from "@/components/ui";
import { ActForm, ActButton } from "@/components/Client";
import Reviews from "@/components/Reviews";
const MapView = dynamic(() => import("@/components/MapView"), { ssr: false });
export default function Clinic({ params }: { params: { id: string } }) {
  const l = getLocale(); const ar = l === "ar"; const c = one("SELECT * FROM businesses WHERE id=? AND kind='clinic'", Number(params.id)); if (!c) notFound();
  const u = currentUser(); const pets = u?.role === "owner" ? myPets(u.id) : []; const fav = u ? one("SELECT 1 x FROM favorites WHERE user_id=? AND target_type='clinic' AND target_id=?", u.id, c.id) : null;
  const docs = q("SELECT * FROM doctors WHERE clinic_id=?", c.id); const now = new Date().toISOString().slice(0, 16);
  return (<div className="space-y-8"><div><div className="flex gap-2 items-center flex-wrap"><h1>{ar && c.name_ar ? c.name_ar : c.name}</h1><Demo is={c.is_demo} ar={ar} /><Verified v={c.verified} ar={ar} />{u?.role === "owner" && <ActButton action="favorite.toggle" body={{ target_type: "clinic", target_id: c.id }} label={fav ? "♥" : "♡ " + (ar ? "حفظ" : "Save")} />}</div><p className="text-gray-600">{c.description}</p><p className="text-sm mt-1">{c.address} · {c.phone}</p></div>
    {c.lat && <MapView points={[{ lat: c.lat, lng: c.lng, label: c.name }]} height={240} />}
    {docs.map((d: any) => { const slots = q("SELECT s.* FROM slots s WHERE s.doctor_id=? AND s.starts_at>? AND NOT EXISTS (SELECT 1 FROM appointments a WHERE a.slot_id=s.id AND a.status IN ('booked','completed')) ORDER BY s.starts_at LIMIT 24", d.id, now);
      return (<section key={d.id} className="card space-y-3"><h2>{d.name} <span className="text-sm font-normal text-gray-600">· {d.specialization}</span></h2>
        {!slots.length ? <p className="text-sm text-gray-500">{ar ? "لا توجد مواعيد متاحة." : "No open slots."}</p> : u?.role === "owner" ? (pets.length ? <ActForm action="appointment.book" submit={ar ? "تأكيد الحجز" : "Confirm booking"} success={ar ? "تم الحجز! راجع لوحة التحكم." : "Booked! See your dashboard."} fields={[{ name: "slot_id", label: ar ? "الموعد" : "Time slot", type: "select", required: true, options: slots.map((s: any) => [String(s.id), fmt(s.starts_at)]) }, { name: "pet_id", label: ar ? "الحيوان" : "Pet", type: "select", required: true, options: pets.map((p: any) => [String(p.id), p.name]) }, { name: "reason", label: ar ? "سبب الزيارة" : "Reason for visit" }]} /> : <p className="text-sm">{ar ? "أضف حيوانًا أليفًا أولًا." : "Add a pet first in My pets."}</p>) : <p className="text-sm">{ar ? "سجّل الدخول كمالك حيوان للحجز." : "Sign in as a pet owner to book."} ({slots.length} {ar ? "موعد متاح" : "open slots"})</p>}</section>); })}
    <Reviews type="clinic" id={c.id} ar={ar} />
    {u && <details className="text-sm"><summary className="cursor-pointer">{ar ? "الإبلاغ عن مشكلة" : "Report a problem"}</summary><ActForm action="report.create" hidden={{ target_type: "clinic", target_id: c.id }} submit={ar ? "إرسال" : "Send"} fields={[{ name: "kind", label: "", type: "select", required: true, options: [["report", ar ? "بلاغ" : "Report"], ["complaint", ar ? "شكوى" : "Complaint"]] }, { name: "reason", label: ar ? "التفاصيل" : "Details", type: "textarea", required: true }]} /></details>}</div>);
}
