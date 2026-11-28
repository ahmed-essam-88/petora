"use client";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";

export async function act(name: string, body: any = {}) {
  const r = await fetch("/api/act/" + name, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "Request failed"); return j;
}
export function ActButton({ action, body, label, confirm, className = "", ok, redirect }: { action: string; body?: any; label: string; confirm?: string; className?: string; ok?: string; redirect?: string }) {
  const router = useRouter(); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  return (<span className="inline-flex flex-col">
    <button disabled={busy} className={"btn-sm " + className} onClick={async () => { if (confirm && !window.confirm(confirm)) return; setBusy(true); setMsg(""); try { await act(action, body); if (ok) setMsg(ok); redirect ? router.push(redirect) : router.refresh(); } catch (e: any) { setMsg(e.message); } setBusy(false); }}>{busy ? "…" : label}</button>
    {msg && <span className="text-xs text-red-600 mt-1">{msg}</span>}</span>);
}
export type Field = { name: string; label: string; type?: "text" | "number" | "email" | "password" | "date" | "datetime-local" | "textarea" | "select" | "checkbox" | "photo" | "doc"; options?: [string, string][]; required?: boolean; placeholder?: string; value?: any; min?: string };
export function ActForm({ action, fields, submit, hidden = {}, redirect, success, className = "", transform }: { action: string; fields: Field[]; submit: string; hidden?: any; redirect?: string; success?: string; className?: string; transform?: (b: any) => any }) {
  const router = useRouter(); const [err, setErr] = useState(""); const [okMsg, setOk] = useState(""); const [busy, setBusy] = useState(false); const ref = useRef<HTMLFormElement>(null);
  async function upload(file: File, kind: string) { const fd = new FormData(); fd.append("file", file); fd.append("kind", kind); const r = await fetch("/api/upload", { method: "POST", body: fd }); const j = await r.json(); if (!r.ok) throw new Error(j.error); return j.file as string; }
  return (<form ref={ref} className={"space-y-3 " + className} onSubmit={async (e) => {
    e.preventDefault(); setErr(""); setOk(""); setBusy(true);
    try {
      const fd = new FormData(ref.current!); const body: any = { ...hidden };
      for (const f of fields) {
        if (f.type === "checkbox") body[f.name] = fd.get(f.name) === "on";
        else if (f.type === "photo" || f.type === "doc") { const file = fd.get(f.name) as File; if (file && file.size) body[f.type === "doc" ? "file_path" : f.name] = await upload(file, f.type === "doc" ? "doc" : "pub"); }
        else body[f.name] = fd.get(f.name);
      }
      const out = await act(action, transform ? transform(body) : body);
      setOk(success || "Saved"); if (redirect) router.push(redirect.replace("{id}", out.id)); else { router.refresh(); if (!success) ref.current?.reset(); }
    } catch (e: any) { setErr(e.message); } setBusy(false);
  }}>
    {fields.map((f) => (<label key={f.name} className={f.type === "checkbox" ? "flex items-center gap-2 text-sm" : "block text-sm"}>
      {f.type === "checkbox" ? <><input type="checkbox" name={f.name} defaultChecked={!!f.value} /> {f.label}</> : <>
        <span className="font-medium text-ink">{f.label}{f.required && " *"}</span>
        {f.type === "textarea" ? <textarea name={f.name} required={f.required} defaultValue={f.value} placeholder={f.placeholder} rows={3} className="input" />
          : f.type === "select" ? <select name={f.name} required={f.required} defaultValue={f.value ?? ""} className="input">{!f.required && <option value=""></option>}{f.options?.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          : f.type === "photo" || f.type === "doc" ? <input type="file" name={f.name} accept={f.type === "doc" ? "image/*,application/pdf" : "image/*"} className="input" />
          : <input type={f.type || "text"} name={f.name} required={f.required} defaultValue={f.value} placeholder={f.placeholder} min={f.min} step={f.type === "number" ? "any" : undefined} className="input" />}</>}
    </label>))}
    {err && <p role="alert" className="text-sm text-red-600">{err}</p>}{okMsg && <p className="text-sm text-leaf-700">{okMsg}</p>}
    <button disabled={busy} className="btn">{busy ? "…" : submit}</button></form>);
}
export function LocaleSwitch({ locale }: { locale: string }) {
  const router = useRouter();
  return <button className="text-sm underline" onClick={() => { document.cookie = `petora_locale=${locale === "ar" ? "en" : "ar"}; path=/; max-age=31536000; samesite=lax`; router.refresh(); }}>{locale === "ar" ? "English" : "العربية"}</button>;
}
export function LogoutButton({ label }: { label: string }) {
  const router = useRouter(); return <button className="text-sm underline" onClick={async () => { await act("auth.logout"); router.push("/"); router.refresh(); }}>{label}</button>;
}
export function AuthForm({ mode, locale }: { mode: "login" | "register"; locale: string }) {
  const [role, setRole] = useState("owner"); const ar = locale === "ar";
  const biz = ["clinic", "shop", "shelter", "provider"].includes(role);
  const roles: [string, string][] = [["owner", ar ? "مالك حيوان أليف" : "Pet owner"], ["clinic", ar ? "عيادة بيطرية" : "Veterinary clinic"], ["vet", ar ? "طبيب بيطري" : "Veterinarian"], ["shop", ar ? "متجر مستلزمات" : "Pet shop"], ["shelter", ar ? "مأوى حيوانات" : "Animal shelter"], ["provider", ar ? "مقدم خدمات" : "Service provider"]];
  const fields: Field[] = mode === "login" ? [{ name: "email", label: ar ? "البريد الإلكتروني" : "Email", type: "email", required: true }, { name: "password", label: ar ? "كلمة المرور" : "Password", type: "password", required: true }]
    : [{ name: "name", label: ar ? "الاسم" : "Full name", required: true }, { name: "email", label: ar ? "البريد الإلكتروني" : "Email", type: "email", required: true }, { name: "password", label: ar ? "كلمة المرور (8 أحرف على الأقل، حروف وأرقام)" : "Password (8+ chars, letters and numbers)", type: "password", required: true }, { name: "city", label: ar ? "المدينة" : "City" }, { name: "phone", label: ar ? "الهاتف" : "Phone" }, ...(biz ? [{ name: "businessName", label: ar ? "اسم النشاط" : "Business name", required: true } as Field] : [])];
  return (<div className="space-y-3">
    {mode === "register" && <label className="block text-sm"><span className="font-medium">{ar ? "نوع الحساب" : "Account type"}</span><select value={role} onChange={(e) => setRole(e.target.value)} className="input">{roles.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>}
    <ActForm key={role + mode} action={mode === "login" ? "auth.login" : "auth.register"} fields={fields} submit={mode === "login" ? (ar ? "دخول" : "Sign in") : (ar ? "إنشاء الحساب" : "Create account")} hidden={{ role, locale }} redirect="/dashboard" success="OK" /></div>);
}
export function Autoreload({ ms }: { ms: number }) { const r = useRouter(); useEffect(() => { const i = setInterval(() => r.refresh(), ms); return () => clearInterval(i); }, [r, ms]); return null; }
