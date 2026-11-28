import Link from "next/link";
import { getLocale } from "@/lib/i18n";
import { AuthForm } from "@/components/Client";
export default function Login() { const l = getLocale(); return <div className="max-w-md mx-auto card"><h1 className="mb-4">{l === "ar" ? "تسجيل الدخول" : "Sign in"}</h1><AuthForm mode="login" locale={l} /><p className="text-sm mt-4">{l === "ar" ? "ليس لديك حساب؟" : "No account?"} <Link className="underline" href="/register">{l === "ar" ? "أنشئ حسابًا" : "Create one"}</Link></p></div>; }
