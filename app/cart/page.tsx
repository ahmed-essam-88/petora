import { redirect } from "next/navigation";
import Link from "next/link";
import { q, setting } from "@/lib/db";
import { getLocale } from "@/lib/i18n";
import { currentUser } from "@/lib/auth";
import { money } from "@/lib/util";
import { ActForm, ActButton } from "@/components/Client";
import { ownerPayee } from "@/lib/actions";
export default function Cart() {
  const l = getLocale(); const ar = l === "ar"; const u = currentUser(); if (!u) redirect("/login"); if (u.role !== "owner") redirect("/dashboard");
  const items = q("SELECT c.qty, p.* FROM cart_items c JOIN products p ON p.id=c.product_id WHERE c.user_id=?", u.id); const sub = items.reduce((s: number, i: any) => s + i.qty * i.price_cents, 0);
  const ship = sub >= Number(setting("free_shipping_over_cents", "150000")) ? 0 : Number(setting("shipping_cents", "5000")); const gw = setting("gateway_enabled", "0") === "1";
  if (!items.length) return <div className="card text-center">{ar ? "سلتك فارغة." : "Your cart is empty."} <Link href="/shop" className="underline">{ar ? "تسوّق" : "Shop"}</Link></div>;
  return (<div className="grid md:grid-cols-2 gap-8"><div className="space-y-3"><h1>{ar ? "السلة" : "Cart"}</h1>{items.map((i: any) => <div key={i.id} className="card !p-3 flex justify-between items-center"><div><b>{ar && i.name_ar ? i.name_ar : i.name}</b><div className="text-sm">{i.qty} × {money(i.price_cents)}</div></div><ActButton action="cart.set" body={{ product_id: i.id, qty: 0 }} label={ar ? "إزالة" : "Remove"} /></div>)}
    <p>{ar ? "المجموع الفرعي" : "Subtotal"}: <b>{money(sub)}</b><br />{ar ? "الشحن" : "Shipping"}: {money(ship)} <span className="text-xs text-gray-500">({ar ? "قبل أي كود خصم" : "before any promo code; the exact total is shown on your order"})</span></p></div>
    <div className="card"><h2 className="mb-3">{ar ? "إتمام الطلب" : "Checkout"}</h2>
      <ActForm action="checkout" redirect="/orders/{id}" submit={ar ? "تأكيد الطلب" : "Place order"} fields={[{ name: "ship_name", label: ar ? "الاسم" : "Name", required: true, value: u.name }, { name: "ship_phone", label: ar ? "الهاتف" : "Phone", required: true, value: u.phone }, { name: "ship_address", label: ar ? "العنوان" : "Address", required: true }, { name: "ship_city", label: ar ? "المدينة" : "City", value: u.city }, { name: "promo", label: ar ? "كود الخصم" : "Promo code" }, { name: "note", label: ar ? "ملاحظات" : "Notes" },
        { name: "payment_method", label: ar ? "طريقة الدفع" : "Payment method", type: "select", required: true, options: [["cod", ar ? "الدفع عند الاستلام" : "Cash on delivery"], ["bank_transfer", ar ? "تحويل بنكي" : "Bank transfer"], ...(gw ? [["gateway", ar ? "بطاقة (بوابة دفع)" : "Card (payment gateway)"] as [string, string]] : [])] }]} />
      <p className="text-xs text-gray-600 mt-3">{ar ? "التحويل البنكي: تُرسل المبلغ إلى حساب صاحب المتجر ثم تُدخل رقم المرجع ويؤكده المشرف. لا نعتبر الدفع ناجحًا قبل التأكيد." : "Bank transfer: you pay the store owner's account, enter your reference, and an admin confirms it. A payment is never marked successful before confirmation."} <br />{ar ? "حساب الدفع:" : "Pay to:"} {ownerPayee()}</p></div></div>);
}
