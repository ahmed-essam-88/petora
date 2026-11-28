# LOCAL_SETUP.md: run PETORA with no paid service

Requirements: Node.js 22.5 or newer (uses the built-in SQLite). Nothing else.

```bash
git clone https://github.com/ahmed-essam-88/petora && cd petora
npm install
cp .env.example .env.local        # set SESSION_SECRET (openssl rand -hex 32)
npm run setup                     # migrations + DEMO data (optional, local testing only)
npm run dev                       # http://localhost:3000
# production: npm run build && npm start
```

## Admin account
The email `hmada12hoka@gmail.com` (change with `ADMIN_EMAILS=a@x.com,b@y.com`) becomes **administrator when it registers**. Go to /register and choose your own password. No password is stored in the repo. Register your admin account first on any new deployment.

Demo accounts (`*@petora.example`, password `Demo12345pw`) exist only if you run `npm run seed`. They are flagged DEMO. Delete them before real use.

## Payments (owner revenue)
Admin > Settings > `owner_payment_account`: put your bank / InstaPay / wallet details. Customers pay by cash on delivery or bank transfer into that account, submit a reference, and you confirm it in the admin dashboard. Online card gateways are not built in (see docs/API.md for the webhook adapter).

## AI (optional, free, local)
See docs/AI.md. Without Ollama the assistant page shows "unavailable". It never fakes answers.

## Backup and restore
SQLite: stop the app, copy `data/petora.db` and the `uploads/` folder. Restore by copying them back. Or `sqlite3 data/petora.db ".backup backup.db"` while running.

## Tests and audit
`npm test` runs the automated tests. `npm run audit:free` scans for paid dependencies.

## Vercel demo
Deploys as a labelled demo: SQLite lives in `/tmp` and resets, uploads are not kept. For real use, run locally or on a server with a disk.
