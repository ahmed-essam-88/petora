import Link from "next/link";
import { q } from "@/lib/db";
import { getLocale, t } from "@/lib/i18n";
import { Thumb, EMOJI, Demo } from "@/components/ui";
export default function Home() {
  const l = getLocale(); const ar = l === "ar";
  const tiles: [string, string, string, string][] = [["/vets", "🩺", ar ? "احجز عند طبيب بيطري" : "Book a vet", ar ? "عيادات موثّقة ومواعيد فعلية بدون تعارض" : "Verified clinics and real slots, no double booking"], ["/adopt", "🐕", ar ? "تبنَّ بمسؤولية" : "Adopt responsibly", ar ? "مآوي موثّقة وطلبات تُراجع" : "Verified shelters and reviewed applications"], ["/shop", "🛒", ar ? "متجر المستلزمات" : "Pet shop", ar ? "طعام وألعاب وعناية" : "Food, toys and care supplies"], ["/services", "✂️", ar ? "خدمات الحيوانات" : "Pet services", ar ? "عناية وتدريب وإقامة وتنزيه" : "Grooming, training, boarding, walking"]];
  const animals = q("SELECT * FROM adoption_listings WHERE moderation='approved' AND status='available' ORDER BY id DESC LIMIT 3");
  return (<div className="space-y-12">
    <section className="rounded-3xl bg-gradient-to-br from-brand-100 via-white to-leaf-50 p-8 md:p-14 shadow-card"><h1 className="text-4xl md:text-5xl max-w-2xl leading-tight">{t("heroTitle", l)}</h1><p className="mt-4 max-w-xl text-lg text-gray-600">{t("heroSub", l)}</p>
      <div className="mt-6 flex gap-3"><Link href="/vets" className="btn">{t("book", l)}</Link><Link href="/register" className="btn-ghost">{t("signup", l)}</Link></div><p className="text-6xl mt-8" aria-hidden>🐕 🐈 🐇 🐦</p></section>
    <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">{tiles.map(([h, e, tt, d]) => <Link key={h} href={h} className="card hover:-translate-y-1 transition"><div className="text-4xl">{e}</div><h2 className="mt-2">{tt}</h2><p className="text-sm text-gray-600 mt-1">{d}</p></Link>)}</section>
    {animals.length > 0 && <section><h2 className="mb-4">{ar ? "بانتظار بيت" : "Waiting for a home"}</h2><div className="grid sm:grid-cols-3 gap-4">{animals.map((a: any) => <Link key={a.id} href={`/adopt/${a.id}`} className="card"><Thumb photo={a.photo} emoji={EMOJI[a.species] || "🐾"} /><div className="mt-2 font-bold">{a.name} <Demo is={a.is_demo} ar={ar} /></div><div className="text-sm text-gray-600">{a.breed} · {a.city}</div></Link>)}</div></section>}
  </div>);
}
