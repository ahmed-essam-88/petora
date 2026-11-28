import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getLocale } from "@/lib/i18n";
import { Owner, Clinic, Shop, Shelter, Provider, Admin } from "@/components/Dash";
import { ActForm } from "@/components/Client";
export default function Dash({ params }: { params: { role: string } }) {
  const u = currentUser(); if (!u) redirect("/login"); if (params.role !== u.role) redirect("/dashboard/" + u.role); const ar = getLocale() === "ar";
  const body = u.role === "owner" ? <Owner u={u} ar={ar} /> : u.role === "clinic" || u.role === "vet" ? <Clinic u={u} ar={ar} /> : u.role === "shop" ? <Shop u={u} ar={ar} /> : u.role === "shelter" ? <Shelter u={u} ar={ar} /> : u.role === "provider" ? <Provider u={u} ar={ar} /> : <Admin ar={ar} />;
  return (<div className="space-y-8"><h1>{ar ? "لوحة التحكم" : "Dashboard"} <span className="badge badge-ok align-middle">{u.role}</span></h1>{body}
    <details className="card max-w-lg"><summary className="cursor-pointer font-semibold">{ar ? "حسابي" : "My account"}</summary><ActForm action="profile.update" submit="Save" fields={[{ name: "name", label: "Name", value: u.name }, { name: "phone", label: "Phone", value: u.phone }, { name: "city", label: "City", value: u.city }]} />
      <div className="mt-4"><ActForm action="password.change" submit="Change password" success="Changed, please sign in again" redirect="/login" fields={[{ name: "current", label: "Current password", type: "password", required: true }, { name: "next", label: "New password", type: "password", required: true }]} /></div></details></div>);
}
