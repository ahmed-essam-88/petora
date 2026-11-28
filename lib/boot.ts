import { one } from "./db";
import { seedDemo } from "./seed";
// On Vercel (ephemeral disk) the app runs as a labelled DEMO: demo data is re-created on each cold start.
export const isDemoHost = () => !!process.env.VERCEL;
const remote = () => !!(process.env.TURSO_URL && process.env.TURSO_TOKEN);
export function boot() { if (isDemoHost() && !remote() && !one("SELECT 1 x FROM users LIMIT 1")) seedDemo(); }
