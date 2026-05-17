#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:5000}"

echo "===== HEALTH CHECK ====="
curl -fsS "$BASE_URL/health" | python3 -m json.tool

echo "===== JOB LIST CHECK ====="
curl -fsS "$BASE_URL/api/jobs?limit=3" | python3 -m json.tool

echo "===== JOB SEARCH CHECK ====="
curl -fsS "$BASE_URL/api/jobs?q=backend&limit=3" | python3 -m json.tool

echo "===== JOB DETAIL CHECK ====="
curl -fsS "$BASE_URL/api/jobs/backend-software-engineer-melbourne-seek" | python3 -m json.tool

echo "===== A/B CTA ASSIGNMENT CHECK ====="
curl -fsS -X POST "$BASE_URL/api/experiments/apply-cta-assignment" \
  -H "Content-Type: application/json" \
  -d '{"anonymousUserId":"curl_api_check_user"}' | python3 -m json.tool

echo "===== EVENT TRACKING CHECK ====="
JOB_ID=$(curl -fsS "$BASE_URL/api/jobs/backend-software-engineer-melbourne-seek" \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['id'])")

curl -fsS -X POST "$BASE_URL/api/events" \
  -H "Content-Type: application/json" \
  -d "{\"eventType\":\"JOB_VIEW\",\"jobId\":\"$JOB_ID\",\"variant\":\"A\"}" | python3 -m json.tool

curl -fsS -X POST "$BASE_URL/api/events" \
  -H "Content-Type: application/json" \
  -d "{\"eventType\":\"APPLY_CLICK\",\"jobId\":\"$JOB_ID\",\"variant\":\"A\"}" | python3 -m json.tool

echo "===== ANALYTICS CHECK ====="
curl -fsS "$BASE_URL/api/analytics/summary" | python3 -m json.tool

echo "===== API SMOKE CHECK PASSED ====="