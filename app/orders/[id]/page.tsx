import { notFound, redirect } from "next/navigation";
import { one, q } from "@/lib/db";
import { getLocale } from "@/lib/i18n";
import { currentUser } from "@/lib/auth";
import { money } from "@/lib/util";
import { ActForm, ActButton, Autoreload } from "@/components/Client";
const FLOW = ["pending", "confirmed", "shipped", "delivered"];
export default function Order({ params }: { params: { id: string } }) {
  const l = getLocale(); const ar = l === "ar"; const u = currentUser(); if (!u) redirect("/login");
  const o = one("SELECT * FROM orders WHERE id=?", Number(params.id)); if (!o || (o.user_id !== u.id && u.role !== "admin")) notFound();
  const items = q("SELECT * FROM order_items WHERE order_id=?", o.id); const pay = one("SELECT * FROM payments WHERE order_id=?", o.id); const idx = FLOW.indexOf(o.status);
  return (<div className="max-w-2xl mx-auto space-y-5"><Autoreload ms={15000} /><h1>{ar ? "الطلب" : "Order"} {o.reference}</h1>
    <div className="flex gap-2 flex-wrap">{FLOW.map((s, i) => <span key={s} className={"badge " + (i <= idx && !["cancelled", "refunded"].includes(o.status) ? "badge-ok" : "badge-warn")}>{s}</span>)}{["cancelled", "refunded"].includes(o.status) && <span className="badge bg-red-100 text-red-800">{o.status}</span>}</div>
    <div className="card"><table><tbody>{items.map((i: any) => <tr key={i.id}><td>{i.name} × {i.qty}</td><td className="text-end">{money(i.unit_cents * i.qty)}</td></tr>)}<tr><td>{ar ? "الشحن" : "Shipping"}</td><td className="text-end">{money(o.shipping_cents)}</td></tr>{o.discount_cents > 0 && <tr><td>{ar ? "خصم" : "Discount"} ({o.promo_code})</td><td className="text-end">-{money(o.discount_cents)}</td></tr>}<tr><td><b>{ar ? "الإجمالي" : "Total"}</b></td><td className="text-end"><b>{money(o.total_cents)}</b></td></tr></tbody></table></div>
    <div className="card text-sm space-y-1"><div>{ar ? "الدفع:" : "Payment:"} <b>{o.payment_method}</b> · <b>{o.payment_status}</b></div>{pay && o.payment_method === "bank_transfer" && <div>{ar ? "حوّل المبلغ إلى:" : "Transfer the total to:"} <b>{pay.payee_account}</b></div>}
      {o.payment_method === "bank_transfer" && o.payment_status !== "paid" && o.user_id === u.id && <ActForm action="payment.submitReference" hidden={{ order_id: o.id }} submit={ar ? "إرسال رقم المرجع" : "Submit transfer reference"} success={ar ? "تم، بانتظار تأكيد المشرف" : "Sent, awaiting admin confirmation"} fields={[{ name: "reference", label: ar ? "رقم مرجع التحويل" : "Transfer reference", required: true, value: pay?.customer_reference }]} />}
      {o.payment_method === "cod" && <div>{ar ? "ستدفع عند الاستلام." : "You pay on delivery."}</div>}</div>
    <div className="flex gap-3 flex-wrap">{o.user_id === u.id && o.status === "pending" && <ActButton action="order.cancel" body={{ id: o.id }} label={ar ? "إلغاء الطلب" : "Cancel order"} confirm="Cancel?" />}
      {o.user_id === u.id && o.payment_status === "paid" && ["confirmed", "shipped", "delivered"].includes(o.status) && <details><summary className="btn-sm cursor-pointer">{ar ? "طلب استرداد" : "Request refund"}</summary><ActForm action="refund.request" hidden={{ order_id: o.id }} submit={ar ? "إرسال" : "Send"} fields={[{ name: "reason", label: ar ? "السبب" : "Reason", type: "textarea", required: true }]} /></details>}</div></div>);
}
