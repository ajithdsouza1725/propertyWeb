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
SINCE=$(psql -d "$DB" -tAc "select now()")
MARK=$(mktemp); trap 'rm -f "$MARK"' EXIT   # file-time marker for photos uploaded during the run
psql -d "$DB" -qc "delete from otp_codes"
fail=0
for suite in core features round2 flows deep improvements; do
  echo "=== $suite"
  psql -d "$DB" -qc "delete from otp_codes"   # OTP sends are limited to 5 per number per hour
  out=$(node "$suite.mjs" 2>&1); rc=$?
  printf "%s\n" "$out" | grep -E "^(FAIL|.*passed)"
  { [ $rc = 0 ] && ! printf "%s\n" "$out" | grep -q "^FAIL"; } || fail=1
done
echo "=== cleanup (keeping properties <= $KEEP_ID, sequence $KEEP_SEQ)"
psql -d "$DB" -q -v keep_max_id="$KEEP_ID" -v keep_seq="$KEEP_SEQ" -v since="'$SINCE'" -f cleanup.sql
# Photos uploaded during the run that no listing uses go to the Trash (not deleted).
UPLOADS="${UPLOADS_DIR:-$HOME/.mangalorehomes/uploads}"
if [ -d "$UPLOADS" ]; then
  find "$UPLOADS" -maxdepth 1 -name 'p_*_*.*' -newer "$MARK" -print0 | while IFS= read -r -d '' f; do
    name=$(basename "$f")
    used=$(psql -d "$DB" -tAc "select count(*) from property_images where image_url like '%$name'")
    [ "$used" = 0 ] && mv "$f" "$HOME/.Trash/" && echo "  trashed test photo $name"
  done
fi
exit $fail
