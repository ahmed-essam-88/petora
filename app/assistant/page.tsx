import { getLocale, t } from "@/lib/i18n";
import { aiStatus } from "@/lib/ai";
import Assistant from "@/components/Assistant";
const TERMS: [string, string, string, string][] = [["Spay / Neuter", "التعقيم", "Surgery that prevents reproduction.", "جراحة تمنع التكاثر."], ["Core vaccines", "اللقاحات الأساسية", "Vaccines recommended for most pets of a species. Your vet decides the schedule.", "لقاحات يُنصح بها لمعظم الحيوانات من النوع، ويحدد طبيبك الجدول."], ["Microchip", "الشريحة", "A tiny ID chip placed under the skin that helps reunite lost pets.", "شريحة تعريف صغيرة تحت الجلد تساعد في إعادة الحيوان الضائع."], ["Parasite prevention", "الوقاية من الطفيليات", "Regular treatment against fleas, ticks and worms as advised by a vet.", "علاج دوري ضد البراغيث والقراد والديدان بإشراف الطبيب."], ["Body condition score", "مقياس حالة الجسم", "A vet's 1-9 scale describing whether a pet is under or overweight.", "مقياس من 1 إلى 9 يحدد نحافة أو سمنة الحيوان."]];
const QS = ["What vaccines does my pet need this year?", "Is my pet's weight healthy?", "What food and portion size do you recommend?", "How often should we do parasite prevention?", "Which warning signs mean I should come in right away?", "Should we discuss spay/neuter or a microchip?"];
const QS_AR = ["ما اللقاحات التي يحتاجها حيواني هذا العام؟", "هل وزن حيواني صحي؟", "ما الغذاء والكمية المناسبة؟", "كم مرة نجري الوقاية من الطفيليات؟", "ما العلامات التي تستدعي المجيء فورًا؟", "هل نناقش التعقيم أو الشريحة؟"];
export default async function Page() {
  const l = getLocale(); const ar = l === "ar"; const st = await aiStatus();
  return (<div className="space-y-8 max-w-3xl mx-auto"><h1>{t("assistant", l)}</h1><div className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-800" role="note">{t("notVet", l)}</div>
    <Assistant locale={l} available={st.available} reason={st.reason} model={st.model} />
    <section><h2 className="mb-2">{ar ? "أسئلة جاهزة لزيارة الطبيب" : "Questions to prepare for a vet visit"} <span className="badge badge-warn">{ar ? "قائمة ثابتة، ليست ذكاءً اصطناعيًا" : "static list, not AI"}</span></h2><ul className="list-disc ps-6 text-sm space-y-1">{(ar ? QS_AR : QS).map((x) => <li key={x}>{x}</li>)}</ul></section>
    <section><h2 className="mb-2">{ar ? "مصطلحات الرعاية" : "Care terminology"} <span className="badge badge-warn">{ar ? "قاموس ثابت" : "static glossary"}</span></h2><div className="space-y-2">{TERMS.map(([e, a, de, da]) => <div key={e} className="card !p-3"><b>{ar ? a : e}</b><div className="text-sm text-gray-600">{ar ? da : de}</div></div>)}</div></section></div>);
}
