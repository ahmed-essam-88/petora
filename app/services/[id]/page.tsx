import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { getLocale } from "@/lib/i18n";
import { currentUser } from "@/lib/auth";
import { money } from "@/lib/util";
import { myPets } from "@/lib/queries";
import { Demo, Verified, EMOJI } from "@/components/ui";
import { ActForm } from "@/components/Client";
import Reviews from "@/components/Reviews";
export default function Service({ params }: { params: { id: string } }) {
  const l = getLocale(); const ar = l === "ar"; const s = one("SELECT s.*, b.name bname, b.city, b.verified, b.address FROM services s JOIN businesses b ON b.id=s.provider_id WHERE s.id=?", Number(params.id)); if (!s) notFound(); const u = currentUser(); const pets = u?.role === "owner" ? myPets(u.id) : [];
  return (<div className="space-y-6 max-w-2xl"><div className="text-5xl">{EMOJI[s.type]}</div><div className="flex gap-2 items-center"><h1>{s.title}</h1><Demo is={s.is_demo} ar={ar} /></div><p>{s.description}</p><p className="text-sm">{s.bname} <Verified v={s.verified} ar={ar} /> · {s.address} · {s.city}</p><p className="text-xl font-bold text-brand-700">{money(s.price_cents)} <span className="text-sm font-normal text-gray-500">· {s.duration_min} min · {ar ? "بالدفع للمزوّد مباشرة" : "paid directly to the provider"}</span></p>
    {u?.role === "owner" ? <div className="card"><h2 className="mb-2">{ar ? "اطلب حجزًا" : "Request a booking"}</h2><ActForm action="service.book" hidden={{ service_id: s.id }} submit={ar ? "إرسال الطلب" : "Send request"} success={ar ? "تم إرسال الطلب" : "Request sent. The provider will confirm."} fields={[{ name: "booking_date", label: ar ? "التاريخ" : "Date", type: "date", required: true, min: new Date().toISOString().slice(0, 10) }, { name: "pet_id", label: ar ? "الحيوان" : "Pet", type: "select", options: pets.map((p: any) => [String(p.id), p.name] as [string, string]) }, { name: "note", label: ar ? "ملاحظات" : "Notes" }]} /></div> : <p className="text-sm">{ar ? "سجّل الدخول كمالك حيوان للحجز." : "Sign in as a pet owner to book."}</p>}
    <Reviews type="service" id={s.id} ar={ar} /></div>);
}
