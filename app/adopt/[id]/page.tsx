import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { getLocale } from "@/lib/i18n";
import { currentUser } from "@/lib/auth";
import { Thumb, EMOJI, Demo, Verified } from "@/components/ui";
import { ActForm } from "@/components/Client";
export default function Animal({ params }: { params: { id: string } }) {
  const l = getLocale(); const ar = l === "ar"; const a = one("SELECT l.*, b.name sname, b.verified, b.phone, b.address FROM adoption_listings l JOIN businesses b ON b.id=l.shelter_id WHERE l.id=? AND l.moderation='approved'", Number(params.id)); if (!a) notFound();
  const u = currentUser(); const app = u ? one("SELECT * FROM adoption_applications WHERE listing_id=? AND applicant_id=?", a.id, u.id) : null;
  return (<div className="grid md:grid-cols-2 gap-8"><Thumb photo={a.photo} emoji={EMOJI[a.species] || "🐾"} className="h-80" />
    <div className="space-y-3"><div className="flex gap-2 items-center"><h1>{a.name}</h1><Demo is={a.is_demo} ar={ar} /></div><p>{a.species} · {a.breed} · {a.sex} · {a.age_months} {ar ? "شهر" : "months"} · {a.city}</p><p>{a.description}</p>
      <p className="text-sm">{a.vaccinated ? "✓ " + (ar ? "مُطعَّم" : "Vaccinated") : ""} {a.neutered ? "✓ " + (ar ? "مُعقَّم" : "Neutered") : ""}</p>
      <p className="text-sm">{a.sname} <Verified v={a.verified} ar={ar} /> · {a.address} · {a.phone}</p>
      {app ? <p className="card">{ar ? "حالة طلبك:" : "Your application status:"} <b>{app.status}</b></p> : u?.role === "owner" ? a.status === "available" ? <ActForm action="adoption.apply" hidden={{ listing_id: a.id }} submit={ar ? "تقديم طلب التبني" : "Submit application"} success={ar ? "تم إرسال الطلب" : "Application sent"} fields={[{ name: "housing", label: ar ? "السكن (شقة/بيت، حديقة...)" : "Housing (apartment/house, garden...)", required: true }, { name: "experience", label: ar ? "خبرتك مع الحيوانات" : "Experience with animals", type: "textarea", required: true }, { name: "message", label: ar ? "رسالة للمأوى" : "Message to the shelter", type: "textarea" }]} /> : <p>{ar ? "غير متاح حاليًا" : "No longer available"}</p> : <p className="text-sm">{ar ? "سجّل الدخول كمالك حيوان للتقديم." : "Sign in as a pet owner to apply."}</p>}
      {u && <details className="text-sm"><summary className="cursor-pointer">{ar ? "الإبلاغ عن إعلان مشبوه" : "Report suspicious listing"}</summary><ActForm action="report.create" hidden={{ target_type: "adoption", target_id: a.id }} submit={ar ? "إرسال" : "Send"} fields={[{ name: "reason", label: ar ? "السبب" : "Reason", type: "textarea", required: true }]} /></details>}</div></div>);
}
