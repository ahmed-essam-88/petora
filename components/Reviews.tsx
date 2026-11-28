import { reviews, rating } from "@/lib/queries";
import { currentUser } from "@/lib/auth";
import { Stars } from "./ui";
import { ActForm } from "./Client";
export default function Reviews({ type, id, ar }: { type: string; id: number; ar: boolean }) {
  const rs = reviews(type, id); const r = rating(type, id); const u = currentUser();
  return (<section className="space-y-3"><h2>{ar ? "التقييمات" : "Reviews"} <Stars n={r.avg} /> <span className="text-sm text-gray-500">({r.count})</span></h2>
    {rs.map((x: any) => <div key={x.id} className="card !p-3"><b>{x.name}</b> <Stars n={x.rating} /><p className="text-sm">{x.comment}</p></div>)}{!rs.length && <p className="text-sm text-gray-500">{ar ? "لا توجد تقييمات بعد." : "No reviews yet."}</p>}
    {u?.role === "owner" && <details className="card"><summary className="cursor-pointer font-semibold">{ar ? "اكتب تقييمًا" : "Write a review"}</summary><p className="text-xs text-gray-500 my-2">{ar ? "التقييم متاح بعد تجربة فعلية مكتملة فقط." : "Reviews are open after a completed real interaction."}</p>
      <ActForm action="review.save" hidden={{ target_type: type, target_id: id }} submit={ar ? "إرسال" : "Submit"} fields={[{ name: "rating", label: ar ? "التقييم" : "Rating", type: "select", required: true, options: [["5", "5"], ["4", "4"], ["3", "3"], ["2", "2"], ["1", "1"]] }, { name: "comment", label: ar ? "تعليق" : "Comment", type: "textarea" }]} /></details>}</section>);
}
