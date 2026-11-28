import Link from "next/link";
import { getLocale } from "@/lib/i18n";
import { AuthForm } from "@/components/Client";
export default function Register() { const l = getLocale(); return <div className="max-w-md mx-auto card"><h1 className="mb-4">{l === "ar" ? "إنشاء حساب" : "Create account"}</h1><AuthForm mode="register" locale={l} /><p className="text-sm mt-4"><Link className="underline" href="/login">{l === "ar" ? "لديّ حساب بالفعل" : "I already have an account"}</Link></p></div>; }
