# PROJECT_STATUS – 01 BarberFlow

**Status:** complete (all checklist items verified except the limitations below).

## Links
- Repo: https://github.com/ArmanGrigoryan/barberflow (branch `main`)
- Live demo: https://barberflow-flame-zeta.vercel.app (Vercel Hobby + Neon free Postgres, region eu-central-1)
- Demo logins (fake): `owner@barberflow.demo` (owner), `jonas@barberflow.demo` (barber), password `demo1234`

## Architecture
Next.js 16 App Router, `[lang]` segment (en/nl/fr) with `proxy.ts` redirect, server components + server actions, Prisma 7 (driver adapter `pg`), PostgreSQL on Neon, Auth.js v5 credentials (JWT sessions, bcrypt), Zod validation. Double-booking guard = server availability check + PostgreSQL exclusion constraint `booking_no_overlap` (btree_gist). Authorization is enforced in every admin page and server action (`requireUser`); barbers are limited to their own bookings.

## Verified (actually run)
- Unit + integration tests: `npx vitest run` → 15 passed (slot logic, 90-min booking, slot blocked, overlap rejected, simultaneous-request race, cancel reopens, invalid input).
- Playwright e2e: 3 passed locally against `next start` AND 3 passed against the production URL (customer books 90-min cut → slot blocked → owner sees it in admin → cancel reopens slot; admin redirects when signed out; EN/NL/FR homepages).
- `npm run build` passes; `npx eslint src` clean; `node scripts/check-i18n.mjs` → nl/fr have the same 160 keys as en.
- Production smoke test with curl: /en, /nl/services, /fr/team, /en/book, robots.txt, sitemap.xml → 200; /en/admin → 307 to login.

## Git
- Local identity verified in repo: `user.name=Arman`, `user.email=armangrig8@gmail.com`; all commits authored by Arman <armangrig8@gmail.com>.
- No `.env` committed (only `.env.example`). Push: done to origin/main.

## Known limitations
- No emails sent, no payments (simulated, documented in README).
- Times stored as shop-local wall-clock values in UTC columns: no DST/timezone handling.
- Demo and production share one Neon database; `npx prisma db seed` resets it (and would wipe live demo bookings).
- Admin UI strings are translated in all 3 languages; manual/automated accessibility audit (axe/Lighthouse) was NOT run. Layouts are responsive by construction but not visually screenshot-reviewed.
- Seeded "revenue" is computed from demo bookings only; there are no seeded historical bookings, so the dashboard starts nearly empty.
- Lighthouse not run.

## Next action
Move to project 02 (BeautyDesk).
