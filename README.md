# lumen-admin-fe

Admin portal for Lumen Loans. Next.js 15 (App Router) + Tailwind 4, talking directly
to `lumen-backend`'s `/api/admin/*` routes from the browser.

## Run

```bash
cp .env.example .env.local   # set NEXT_PUBLIC_API_URL if the backend isn't on :5001
npm install
npm run dev                  # http://localhost:3001
```

Port 3001 is already in the backend's CORS allow-list. For a deployed URL, add it to
the `cors({ origin: [...] })` list in `lumen-backend/src/server.ts`.

## Pages

| Route | What | Roles |
|---|---|---|
| `/login` | Sign in (`POST /auth`) | — |
| `/` | KPIs, volume chart, status/state/purpose breakdowns (`/analytics`, `/stats`) | all |
| `/applications` | Search, status + date filters, sorting, pagination, CSV export | all (export: admin, reviewer) |
| `/applications/[id]` | Full record, edit, status change, bank verification, audited sensitive reveal, loan agreement PDF, delete, audit log | view: admin/reviewer/viewer · edit: admin/reviewer · reveal/delete: admin |
| `/messages` | Contact form submissions | all |
| `/users` | Team list, add user, activate/deactivate | admin |
| `/account` | Profile, self-deactivate | all |

The JWT is kept in `localStorage`; any 401 (or "deactivated" 403) signs the user out.
