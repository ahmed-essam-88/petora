import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getLocale } from "@/lib/i18n";
import { myPets } from "@/lib/queries";
import { SPECIES } from "@/lib/util";
import { Thumb, EMOJI } from "@/components/ui";
import { ActForm } from "@/components/Client";
export default function Pets() {
  const u = currentUser(); if (!u) redirect("/login"); if (u.role !== "owner") redirect("/dashboard"); const ar = getLocale() === "ar"; const pets = myPets(u.id);
  return (<div className="space-y-6"><h1>{ar ? "حيواناتي" : "My pets"}</h1><div className="grid sm:grid-cols-3 gap-4">{pets.map((p: any) => <Link key={p.id} href={`/pets/${p.id}`} className="card"><Thumb photo={p.photo} emoji={EMOJI[p.species] || "🐾"} className="h-32" /><b className="block mt-2">{p.name}</b><span className="text-sm text-gray-600">{p.species} · {p.breed}</span></Link>)}</div>
    <div className="card max-w-lg"><h2 className="mb-3">{ar ? "إضافة حيوان" : "Add a pet"}</h2><ActForm action="pet.save" submit={ar ? "حفظ" : "Save"} fields={[{ name: "name", label: ar ? "الاسم" : "Name", required: true }, { name: "species", label: ar ? "النوع" : "Species", type: "select", required: true, options: SPECIES.map((s) => [s, s] as [string, string]) }, { name: "breed", label: ar ? "السلالة" : "Breed" }, { name: "birth_date", label: ar ? "تاريخ الميلاد" : "Birth date", type: "date" }, { name: "sex", label: ar ? "الجنس" : "Sex", type: "select", options: [["male", "male"], ["female", "female"]] }, { name: "weight_kg", label: ar ? "الوزن (كجم)" : "Weight (kg)", type: "number" }, { name: "notes", label: ar ? "ملاحظات" : "Notes", type: "textarea" }, { name: "photo", label: ar ? "صورة" : "Photo", type: "photo" }]} /></div></div>);
}
