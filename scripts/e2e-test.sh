#!/bin/bash
BASE="${BASE_URL:-http://localhost:80}"
echo "═══════════════════════════════════════"
echo "  SheetMind E2E Test Suite"
echo "═══════════════════════════════════════"

PASS=0; FAIL=0

check() {
  local desc="$1"; local result="$2"
  if [ "$result" = "PASS" ]; then
    echo "  ✅ $desc"; ((PASS++))
  else
    echo "  ❌ $desc"; ((FAIL++))
  fi
}

echo ""
echo "[ HEALTHZ ]"
HEALTH=$(curl -s $BASE/api/healthz | grep -c '"ok"' || echo 0)
check "GET /api/healthz returns ok" "$([ "$HEALTH" -ge 1 ] && echo PASS || echo FAIL)"

echo ""
echo "[ AUTH ]"
RESP=$(curl -s -X POST $BASE/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin@SheetMind#2026"}')
TOKEN=$(echo $RESP | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
check "Login succeeds" "$([ -n "$TOKEN" ] && echo PASS || echo FAIL)"

UNAUTH=$(curl -s -o /dev/null -w "%{http_code}" $BASE/api/ai-users)
check "Route without token -> 401" "$([ "$UNAUTH" = "401" ] && echo PASS || echo FAIL)"

echo ""
echo "[ AI USERS ]"
AI_RESP=$(curl -s -X POST $BASE/api/ai-users \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"fullName":"E2E Test","phone":"+966599999999","language":"ar"}')
AI_USER_ID=$(echo $AI_RESP | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
ON_KEY=$(echo $AI_RESP | grep -o '"onKey":"[^"]*"' | cut -d'"' -f4)
check "Create AI User" "$([ -n "$AI_USER_ID" ] && echo PASS || echo FAIL)"
check "ON Key generated (starts with ON)" "$(echo $ON_KEY | grep -q '^ON' && echo PASS || echo FAIL)"

echo ""
echo "[ FILES ]"
FILE_RESP=$(curl -s -X POST $BASE/api/files \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"googleFileId":"TEST_GOOGLE_ID","fileName":"test.xlsx"}')
FILE_ID=$(echo $FILE_RESP | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
check "Add file" "$([ -n "$FILE_ID" ] && echo PASS || echo FAIL)"

echo ""
echo "[ FORM WORKFLOWS ]"
WF_RESP=$(curl -s -X POST $BASE/api/form-workflows \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"E2E Form","orgName":"Test Org","config":"{}"}')
WF_ID=$(echo $WF_RESP | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
check "Create Form Workflow" "$([ -n "$WF_ID" ] && echo PASS || echo FAIL)"

for i in 1 2 3 4 5; do
  curl -s -X POST $BASE/api/form-workflows/$WF_ID/submission > /dev/null
done
WF_DATA=$(curl -s $BASE/api/form-workflows/$WF_ID -H "Authorization: Bearer $TOKEN")
COUNT=$(echo $WF_DATA | grep -o '"submissionsCount":[0-9]*' | cut -d: -f2)
check "Atomic counter x5 = 5" "$([ "$COUNT" = "5" ] && echo PASS || echo FAIL)"

curl -s -X POST $BASE/api/form-workflows/$WF_ID/download \
  -H "Authorization: Bearer $TOKEN" > /dev/null
DL=$(curl -s $BASE/api/form-workflows/$WF_ID -H "Authorization: Bearer $TOKEN" | grep -o '"lastDownloadedAt":"[^"]*"' | cut -d'"' -f4)
check "lastDownloadedAt updated" "$([ -n "$DL" ] && [ "$DL" != "null" ] && echo PASS || echo FAIL)"

echo ""
echo "[ ANALYTICS ]"
ANALYTICS=$(curl -s $BASE/api/dashboard/analytics -H "Authorization: Bearer $TOKEN")
check "Analytics endpoint responds" "$(echo $ANALYTICS | grep -c '"totalSessions"' && echo PASS || echo FAIL)"

echo ""
echo "[ CLEANUP ]"
[ -n "$AI_USER_ID" ] && curl -s -X DELETE $BASE/api/ai-users/$AI_USER_ID     -H "Authorization: Bearer $TOKEN" > /dev/null
[ -n "$FILE_ID"    ] && curl -s -X DELETE $BASE/api/files/$FILE_ID            -H "Authorization: Bearer $TOKEN" > /dev/null
[ -n "$WF_ID"      ] && curl -s -X DELETE $BASE/api/form-workflows/$WF_ID     -H "Authorization: Bearer $TOKEN" > /dev/null
echo "  Cleanup done"

echo ""
echo "═══════════════════════════════════════"
echo "  Result: $PASS passed | $FAIL failed"
echo "═══════════════════════════════════════"

if [ $FAIL -eq 0 ]; then
  echo "  🎉 All tests passed!"
  exit 0
else
  echo "  ⚠️  $FAIL test(s) failed"
  exit 1
fi
