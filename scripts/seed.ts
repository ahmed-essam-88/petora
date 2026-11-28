import { seedDemo } from "../lib/seed";
const r = seedDemo();
console.log(r.skipped ? "Demo data already present." : `Demo data created. Demo accounts (*@petora.example) use password: ${(r as any).password}. They are for local testing only. Delete them (Admin > Users) before going live.`);
