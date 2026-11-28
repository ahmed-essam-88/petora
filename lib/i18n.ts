import { cookies } from "next/headers";
export type Locale = "en" | "ar";
export function getLocale(): Locale { return (cookies().get("petora_locale")?.value === "ar" ? "ar" : "en"); }
const D: Record<string, [string, string]> = {
  app: ["PETORA", "بيتورا"], tagline: ["Everything your pet needs, in one place", "كل ما يحتاجه حيوانك الأليف في مكان واحد"],
  vets: ["Vets", "الأطباء"], adopt: ["Adopt", "التبني"], shop: ["Shop", "المتجر"], services: ["Services", "الخدمات"], assistant: ["AI Assistant", "المساعد الذكي"],
  signin: ["Sign in", "تسجيل الدخول"], signup: ["Create account", "إنشاء حساب"], signout: ["Sign out", "تسجيل الخروج"], dashboard: ["Dashboard", "لوحة التحكم"],
  cart: ["Cart", "السلة"], demo: ["DEMO DATA", "بيانات تجريبية"], verified: ["Verified", "موثّق"], unverified: ["Not verified yet", "غير موثّق بعد"],
  search: ["Search", "بحث"], book: ["Book", "احجز"], price: ["Price", "السعر"], all: ["All", "الكل"], city: ["City", "المدينة"], species: ["Species", "النوع"],
  heroTitle: ["Care, adopt and shop for your pets", "رعاية وتبنٍّ وتسوّق لحيواناتك الأليفة"],
  heroSub: ["Book verified vets, keep digital health records, adopt responsibly, and shop pet supplies.", "احجز عند أطباء موثّقين، واحتفظ بسجلات صحية رقمية، وتبنَّ بمسؤولية، وتسوّق مستلزمات حيواناتك."],
  notVet: ["The AI assistant is not a veterinarian. It cannot diagnose illness or recommend medication. In an emergency contact a vet immediately.", "المساعد الذكي ليس طبيبًا بيطريًا ولا يشخّص الأمراض ولا يوصي بأدوية. في الحالات الطارئة تواصل مع طبيب بيطري فورًا."],
  demoNote: ["Demo entries are sample data for trying the app. They are not real clinics, animals, appointments or transactions.", "الإدخالات التجريبية بيانات نموذجية لتجربة التطبيق وليست عيادات أو حيوانات أو مواعيد أو معاملات حقيقية."],
};
export function t(key: string, l: Locale): string { const e = D[key]; return e ? e[l === "ar" ? 1 : 0] : key; }
