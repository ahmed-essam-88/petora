"use client";
import { useState } from "react";
export default function Assistant({ locale, available, reason, model }: { locale: string; available: boolean; reason?: string; model: string }) {
  const ar = locale === "ar"; const [msgs, setMsgs] = useState<{ role: string; content: string }[]>([]); const [input, setInput] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function send(text: string) {
    if (!text.trim()) return; const next = [...msgs, { role: "user", content: text }]; setMsgs(next); setInput(""); setBusy(true); setErr("");
    const r = await fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: next }) }); const j = await r.json();
    if (!r.ok) setErr(j.error || "Error"); else setMsgs([...next, { role: "assistant", content: j.reply + (j.emergency ? "" : "\n\n— " + (ar ? "ذكاء اصطناعي، ليس طبيبًا بيطريًا." : "AI, not a veterinarian.")) }]); setBusy(false);
  }
  return (<div className="space-y-3">
    <div className={"rounded-xl p-3 text-sm " + (available ? "bg-leaf-50 text-leaf-700" : "bg-amber-50 text-amber-800")}>{available ? (ar ? `النموذج المحلي جاهز: ${model}` : `Local model ready: ${model}`) : (ar ? "المساعد الذكي غير متاح حاليًا: " : "AI assistant unavailable: ") + reason}</div>
    <div className="min-h-[200px] space-y-2">{msgs.map((m, i) => <div key={i} className={"p-3 rounded-xl whitespace-pre-wrap " + (m.role === "user" ? "bg-brand-50" : "bg-white border")}>{m.content}</div>)}{busy && <p className="text-sm text-gray-500">…</p>}</div>
    {err && <p className="text-sm text-red-600" role="alert">{err}</p>}
    <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2"><input value={input} onChange={(e) => setInput(e.target.value)} className="input flex-1" placeholder={ar ? "اسأل عن رعاية حيوانك الأليف" : "Ask about general pet care"} /><button className="btn" disabled={busy}>{ar ? "إرسال" : "Send"}</button></form></div>);
}
