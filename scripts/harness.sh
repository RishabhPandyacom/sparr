#!/usr/bin/env bash
# Boots the full stack against mock-supabase for screenshots/e2e checks without Docker:
#   mock Supabase :54321 · FastAPI :8000 · Next.js (production build) :3100
# Stop with: scripts/harness.sh stop
set -euo pipefail
cd "$(dirname "$0")/.."
LOG=${HARNESS_LOG:-/tmp/sparr-harness}
mkdir -p "$LOG"
if [ "${1:-}" = "stop" ]; then
  for f in "$LOG"/*.pid; do [ -f "$f" ] && kill "$(cat "$f")" 2>/dev/null || true; rm -f "$f"; done
  # next-server detaches from npx and outlives it: free the harness ports directly.
  for port in 3100 8000 54321; do fuser -k -TERM "$port/tcp" >/dev/null 2>&1 || true; done
  exit 0
fi
npx tsx scripts/mock-fixtures.ts > "$LOG/fixtures.json"
node scripts/mock-supabase.mjs --fixtures "$LOG/fixtures.json" </dev/null > "$LOG/mock.log" 2>&1 & echo $! > "$LOG/mock.pid"
(cd backend && SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_ANON_KEY=mock SUPABASE_SERVICE_ROLE_KEY=mock-service CORS_ORIGINS=http://localhost:3100 \
  exec python3 -m uvicorn app.main:app --port 8000 > "$LOG/api.log" 2>&1) </dev/null >/dev/null 2>&1 & echo $! > "$LOG/api.pid"
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY=mock NEXT_PUBLIC_API_URL=http://localhost:8000 \
  npx next start -p 3100 </dev/null > "$LOG/web.log" 2>&1 & echo $! > "$LOG/web.pid"
for i in $(seq 1 30); do curl -sf -o /dev/null localhost:3100/ && curl -sf -o /dev/null localhost:8000/docs && break; sleep 1; done
echo "harness up: http://localhost:3100  (demo@sparr.test / demo-password)  logs in $LOG"

# Seed one completed career plan through the real API (as the wizard would).
TOKEN=$(curl -s -X POST "localhost:54321/auth/v1/token?grant_type=password" -H 'content-type: application/json' \
  -d '{"email":"demo@sparr.test","password":"demo-password"}' | python3 -c 'import json,sys; print(json.load(sys.stdin)["access_token"])')
H=(-H "authorization: Bearer $TOKEN" -H 'content-type: application/json')
PLAN=$(curl -s -X POST localhost:8000/api/career-plans "${H[@]}" -d '{"title":"Data Analyst · Sydney"}' | python3 -c 'import json,sys; print(json.load(sys.stdin)["id"])')
curl -s -o /dev/null -X PUT "localhost:8000/api/career-plans/$PLAN/resume" "${H[@]}" -d '{"target_role":"Data Analyst","key_skills":"SQL, Excel, Python, Tableau, statistics, data cleaning","experience":"Data analyst intern at Kite Analytics. Built a weekly dashboard used by 6 leaders and automated a 6-hour report. Capstone: churn model on 23,000 customers.","years_experience":1,"job_description":null}'
curl -s -o /dev/null -X PUT "localhost:8000/api/career-plans/$PLAN/salary" "${H[@]}" -d '{"current_offer":null,"target_salary":90000,"location":"Sydney","currency":"AUD","strategy":"collaborative"}'
curl -s -o /dev/null -X POST "localhost:8000/api/career-plans/$PLAN/generate" "${H[@]}"
echo "seeded career plan $PLAN"
