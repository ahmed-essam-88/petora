# FREE_SERVICES.md

Every dependency, what it costs, limits, and how to replace it. No credit card is needed for anything below.

| Component | Cost | Limits / conditions | Replacement |
|---|---|---|---|
| Next.js, React, TypeScript, Tailwind CSS, Lucide, Leaflet, bcryptjs | Free, MIT/ISC licences, commercial use allowed | None | n/a |
| SQLite (Node built-in `node:sqlite`, Node 22.5+) | Free | Single-file DB, one server process. Experimental flag warning in Node 22. | PostgreSQL: see docs/POSTGRES.md |
| OpenStreetMap tiles (via Leaflet) | Free | OSM tile policy forbids heavy traffic. For a busy site self-host tiles or use another free tile provider. Needs attribution (included). | Self-hosted tile server |
| Ollama + open models (optional AI) | Free, runs on your machine | Needs RAM (1B model about 1.5 GB; 3B about 3 GB). CPU works, GPU is faster. Check the model's licence for commercial use (Llama 3.2 community licence). | Any other Ollama model via `OLLAMA_MODEL` |
| Authentication | Self-hosted (bcrypt + HTTP-only cookie sessions in your DB) | Email verification is not required (no mail provider configured) | Add SMTP later |
| File storage | Local disk (`UPLOAD_DIR`) | Disk-bound | Add a storage adapter (S3-compatible, MinIO) |
| Email | None by default: notifications are in-app only | No email is sent until you set up a free SMTP | Any SMTP |
| Payments | Cash on delivery and manual bank transfer: free, no provider. Online gateway: **not included**, only a provider-independent HMAC webhook | A gateway charges per-transaction fees (not a platform subscription). Disabled until you configure it. | Any gateway via the webhook adapter |
| Hosting, local | Free: your own computer | Must be on to serve | Any VPS you already pay for |
| Hosting, Vercel Hobby (demo link) | Free, no card | **Vercel Hobby is for non-commercial / personal use only.** The disk is ephemeral so data resets: it is a labelled demo, not production. | Run locally or on your own server for commercial use |

Revenue: all payments go to the owner payment account configured in Admin > Settings (`owner_payment_account`). The code has no third-party payee. Fees only apply if you add a gateway.

Run `npm run audit:free` to scan the code for paid services (Firebase, Supabase, OpenAI, Stripe, Mapbox, etc.) and list external hosts.
