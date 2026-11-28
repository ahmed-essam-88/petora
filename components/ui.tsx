import Link from "next/link";
export const Demo = ({ is, ar }: { is: any; ar?: boolean }) => (is ? <span className="badge badge-demo" title={ar ? "بيانات تجريبية" : "Demo data, not real"}>{ar ? "تجريبي" : "DEMO"}</span> : null);
export const Verified = ({ v, ar }: { v: any; ar?: boolean }) => v ? <span className="badge badge-ok">✓ {ar ? "موثّق" : "Verified"}</span> : <span className="badge badge-warn">{ar ? "غير موثّق" : "Not verified"}</span>;
export const EMOJI: Record<string, string> = { dog: "🐕", cat: "🐈", bird: "🐦", rabbit: "🐇", fish: "🐠", reptile: "🦎", other: "🐾", food: "🍖", toys: "🧸", accessories: "🎀", grooming: "🧴", care: "🧼", sitting: "🏠", boarding: "🛏️", training: "🎓", walking: "🦮", transport: "🚗", veterinary: "🩺" };
export function Thumb({ photo, emoji, className = "h-40" }: { photo?: string | null; emoji: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return photo ? <img src={"/api/files/" + photo} alt="" className={"w-full object-cover rounded-xl " + className} /> : <div className={"w-full rounded-xl bg-gradient-to-br from-brand-100 to-leaf-50 flex items-center justify-center text-6xl " + className} aria-hidden>{emoji}</div>;
}
export const Stars = ({ n }: { n: number | null }) => <span aria-label={`${n ?? 0} of 5`} className="text-amber-500">{n ? "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n)) : "☆☆☆☆☆"} <span className="text-gray-500 text-xs">{n ? n.toFixed(1) : ""}</span></span>;
export const Empty = ({ children }: { children: any }) => <div className="card text-gray-500 text-center">{children}</div>;
export const L = Link;
export const fmt = (s: string) => s?.replace("T", " ");
