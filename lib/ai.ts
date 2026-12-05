// Self-hosted AI via Ollama (free, local). If Ollama is not reachable we SAY SO. We never fake an AI answer.
export const aiConfig = () => ({ url: process.env.OLLAMA_URL || "https://ahmed-essam-portfolio-tau.vercel.app", model: process.env.OLLAMA_MODEL || "llama3.2:1b" });
export async function aiStatus(): Promise<{ available: boolean; model: string; reason?: string }> {
  const c = aiConfig();
  if (!c.url) return { available: false, model: c.model, reason: "The free AI service is not reachable right now." };
  try {
    const r = await fetch(c.url + "/api/tags", { signal: AbortSignal.timeout(2500) }); if (!r.ok) throw new Error("HTTP " + r.status);
    const j: any = await r.json(); const has = (j.models || []).some((m: any) => m.name === c.model || m.name.startsWith(c.model.split(":")[0] + ":") && m.name === c.model);
    return has ? { available: true, model: c.model } : { available: false, model: c.model, reason: `Ollama is running but model "${c.model}" is not installed. Run: ollama pull ${c.model}` };
  } catch (e: any) { return { available: false, model: c.model, reason: "Cannot reach Ollama at " + c.url + ". Start it with: ollama serve" }; }
}
const EMERGENCY = /(poison|ate chocolate|can'?t breathe|not breathing|seizure|bleeding|hit by (a )?car|collapsed|bloat|unconscious|swallowed|سم|تسمم|نزيف|تشنج|لا يتنفس|اختناق|غيبوبة|حادث)/i;
export const EMERGENCY_REPLY = { en: "This could be an emergency. Please contact a veterinarian or emergency animal clinic right now. I am an AI, not a vet, and I cannot assess urgent situations.", ar: "قد تكون هذه حالة طارئة. تواصل مع طبيب بيطري أو عيادة طوارئ فورًا. أنا ذكاء اصطناعي ولست طبيبًا ولا أستطيع تقييم الحالات العاجلة." };
export const isEmergency = (s: string) => EMERGENCY.test(s);
const SYSTEM = `You are PETORA's pet-care education assistant. You are NOT a veterinarian.
Rules: never diagnose an illness; never recommend medication, drug names or doses; never say a symptom is harmless; for any health concern tell the user to see a licensed veterinarian.
You may explain general care (feeding basics, exercise, grooming, training, vaccination schedules in general terms), explain veterinary terminology, suggest educational topics, and help prepare questions for a vet visit.
Keep answers short and practical. Reply in the user's language (Arabic or English).`;
export async function askAi(messages: { role: string; content: string }[]): Promise<string> {
  const c = aiConfig();
  const r = await fetch(c.url + "/api/chat", { method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(90000),
    body: JSON.stringify({ model: c.model, stream: false, messages: [{ role: "system", content: SYSTEM }, ...messages.slice(-8).map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content).slice(0, 1500) }))] }) });
  if (!r.ok) throw new Error("Model error " + r.status);
  const j: any = await r.json(); return String(j.message?.content || "").trim();
}
