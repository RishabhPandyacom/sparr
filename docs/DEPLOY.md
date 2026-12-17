# Deploying Sparr

Production is two Vercel projects built from `main`, plus one Supabase project.

| Piece | Vercel project | Root | Serves |
|---|---|---|---|
| Web app | `sparr` | repo root | https://sparr-mu.vercel.app |
| API | `sparr-api` | `backend/` | https://sparr-api-five.vercel.app |
| Database + auth | Supabase | n/a | project `qufxqiexrmacbierdypt` |

Merging to `main` redeploys both. Branch pushes get previews only, so a
feature branch never changes what visitors see.

## Environment variables

`sparr` (web app; set for Production and Preview):

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | the Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the `anon` key |
| `NEXT_PUBLIC_API_URL` | the `sparr-api` production URL, no trailing slash |
| `SUPABASE_SERVICE_ROLE_KEY` | `service_role` key (the waitlist form needs it) |

`sparr-api` (set for Production and Preview):

| Name | Value |
|---|---|
| `SUPABASE_URL` | the Supabase project URL |
| `SUPABASE_ANON_KEY` | the `anon` key |
| `SUPABASE_SERVICE_ROLE_KEY` | `service_role` key. Without it the calendar feed, cohort joins and referral claims return 503 |
| `CORS_ORIGINS` | `https://sparr-mu.vercel.app` (comma-separate more origins) |

`NEXT_PUBLIC_*` values are baked in at build time: change one, then redeploy.
Vercel refuses a `NEXT_PUBLIC_` variable saved as Sensitive/Secret being turned
back into a plain one; delete and re-add it instead.

## Database

Fresh project: run `supabase/migrations/*.sql` in filename order, then
`supabase/seed.sql`. Existing project: run only the migrations it lacks.
`0001` and `0002` are not re-runnable. `0003`, `0004_waitlist_profile_fields` and `0006` to `0009` were re-run twice on a copy of a live project without errors; `0004_resume_studio` and `0005` were not tested that way. Check what a
project has with:

```sql
select table_name from information_schema.tables where table_schema = 'public' order by 1;
```

In Supabase Authentication: Site URL `https://sparr-mu.vercel.app`, redirect
URL `https://sparr-mu.vercel.app/**`. Turn "Confirm email" off until you have
your own mail provider; the built-in mailer allows only a few emails an hour.

Free Supabase projects pause after about a week without activity. Resume from
the dashboard, or upgrade to keep it up.

## Smoke test after any deploy (3 minutes)

1. `GET <api>/api/health` returns `"supabase_configured": true`.
2. `GET <api>/openapi.json` lists the current routes (about 50); a stale API has 13.
3. Sign up at `/signup` with a throwaway address; you land on `/dashboard/welcome`.
4. Finish onboarding, add a job under Applications, reload: it is still there.
5. Open `/dashboard/settings`, export your data, then delete the test account.
6. Signed out, `/features`, `/campus`, `/tools/salary-calculator`, `/pricing`
   and `/privacy` load, and `/dashboard` redirects to `/login`.

If step 3 fails with a network error, check `NEXT_PUBLIC_SUPABASE_URL` points at
a project that is not paused. If a dashboard page shows empty data with no
error, check table grants (`0003_grants.sql`) before anything else.
