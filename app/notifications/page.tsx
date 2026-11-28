import { redirect } from "next/navigation";
import Link from "next/link";
import { q } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { getLocale } from "@/lib/i18n";
import { runReminders } from "@/lib/reminders";
import { ActButton } from "@/components/Client";
export default function Notes() {
  const u = currentUser(); if (!u) redirect("/login"); const ar = getLocale() === "ar"; runReminders(u.id);
  const rows = q("SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 100", u.id);
  return (<div className="max-w-2xl mx-auto space-y-3"><div className="flex justify-between"><h1>{ar ? "الإشعارات" : "Notifications"}</h1><ActButton action="notification.readAll" label={ar ? "تحديد الكل كمقروء" : "Mark all read"} /></div>
    {rows.map((n: any) => <div key={n.id} className={"card !p-3 " + (n.read ? "opacity-70" : "")}><b>{n.title}</b> <span className="text-xs text-gray-500">{n.created_at}</span><div className="text-sm">{n.body}</div>{n.link && <Link className="text-xs underline" href={n.link}>{ar ? "فتح" : "Open"}</Link>}</div>)}{!rows.length && <p className="text-gray-500">{ar ? "لا إشعارات." : "Nothing yet."}</p>}</div>);
}
