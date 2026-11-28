import "./globals.css";
import Link from "next/link";
import type { Metadata } from "next";
import { getLocale, t } from "@/lib/i18n";
import { currentUser } from "@/lib/auth";
import { one } from "@/lib/db";
import { boot, isDemoHost } from "@/lib/boot";
import { LocaleSwitch, LogoutButton } from "@/components/Client";
export const metadata: Metadata = { title: "PETORA", description: "Pet care, vet booking, adoption and marketplace", icons: { icon: "/icon.svg" } };
export const dynamic = "force-dynamic";
export default function RootLayout({ children }: { children: React.ReactNode }) {
  boot(); const l = getLocale(); const u = currentUser(); const unread = u ? one("SELECT COUNT(*) c FROM notifications WHERE user_id=? AND read=0", u.id).c : 0;
  const nav: [string, string][] = [["/vets", t("vets", l)], ["/adopt", t("adopt", l)], ["/shop", t("shop", l)], ["/services", t("services", l)], ["/assistant", t("assistant", l)]];
  return (<html lang={l} dir={l === "ar" ? "rtl" : "ltr"}><body>
    {isDemoHost() && <div className="bg-amber-100 text-amber-900 text-center text-sm py-2 px-3">{l === "ar" ? "هذه نسخة عرض تجريبية: البيانات مؤقتة وتُمسح تلقائيًا. للاستخدام الفعلي شغّل التطبيق محليًا (راجع LOCAL_SETUP.md)." : (process.env.TURSO_URL ? "Live demo on free hosting: sample data and test accounts are shared. Do not enter real personal data. For real use, run PETORA yourself (see LOCAL_SETUP.md)." : "Live demo: data is temporary and resets automatically. For real use, run PETORA yourself (see LOCAL_SETUP.md).")}</div>}
    <header className="border-b bg-white/80 backdrop-blur sticky top-0 z-[1000]"><div className="mx-auto max-w-6xl flex flex-wrap items-center gap-4 px-4 py-3">
      <Link href="/" className="text-2xl font-extrabold text-brand-600 flex items-center gap-2">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/icon.svg" alt="" className="h-8 w-8" />{t("app", l)}</Link>
      <nav className="flex flex-wrap gap-4 text-sm font-medium">{nav.map(([h, n]) => <Link key={h} href={h} className="hover:text-brand-600">{n}</Link>)}</nav>
      <div className="ms-auto flex items-center gap-3"><LocaleSwitch locale={l} />
        {u ? <><Link href="/notifications" className="text-sm relative" aria-label="Notifications">🔔{unread > 0 && <span className="absolute -top-2 -end-3 bg-red-600 text-white rounded-full text-[10px] px-1">{unread}</span>}</Link>
          {u.role === "owner" && <Link href="/cart" className="text-sm">🛒 {t("cart", l)}</Link>}
          <Link href="/dashboard" className="btn-sm">{t("dashboard", l)}</Link><LogoutButton label={t("signout", l)} /></>
          : <><Link href="/login" className="text-sm font-semibold">{t("signin", l)}</Link><Link href="/register" className="btn !py-1.5">{t("signup", l)}</Link></>}</div></div></header>
    <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    <footer className="border-t mt-12 py-6 text-center text-xs text-gray-500 px-4">{t("notVet", l)} · {t("demoNote", l)}</footer>
  <footer style={{textAlign:"center",padding:"14px 16px",fontSize:13,opacity:0.75}}><span dir="rtl" lang="ar">© احمد عصام محمد توفيق حسن</span></footer></body></html>);
}
