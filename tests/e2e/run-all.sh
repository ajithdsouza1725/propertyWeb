#!/usr/bin/env bash
# Runs every end-to-end suite against a running app, then removes the test data.
# Needs: website on :3010, API on :8080, Google Chrome (for flows/deep), psql.
#   ADMIN_PASSWORD=... ./tests/e2e/run-all.sh
set -u
cd "$(dirname "$0")"
: "${ADMIN_PASSWORD:?set ADMIN_PASSWORD to the admin account password}"
DB="${PGDATABASE:-propertyweb}"
KEEP_ID=$(psql -d "$DB" -tAc "select coalesce(max(id),0) from properties")
KEEP_SEQ=$(psql -d "$DB" -tAc "select last_value from property_listing_code_seq")
psql -d "$DB" -qc "delete from otp_codes"
fail=0
for suite in core features round2 flows deep; do
  echo "=== $suite"
  out=$(node "$suite.mjs" 2>&1); rc=$?
  printf "%s\n" "$out" | grep -E "^(FAIL|.*passed)"
  { [ $rc = 0 ] && ! printf "%s\n" "$out" | grep -q "^FAIL"; } || fail=1
done
echo "=== cleanup (keeping properties <= $KEEP_ID, sequence $KEEP_SEQ)"
psql -d "$DB" -q -v keep_max_id="$KEEP_ID" -v keep_seq="$KEEP_SEQ" -f cleanup.sql
exit $fail
