#!/usr/bin/env bash
# Read-only launch checklist. Load the production settings first, then run:
#   set -a; source backend/.env.production; source propertyweb/.env.production; set +a
#   API_URL=https://api.example.com ./scripts/go-live-check.sh
# Prints PASS/FAIL per item and exits non-zero if anything must be fixed.
set -u
: "${JWT_SECRET:=}"
API_URL="${API_URL:-http://localhost:8080}"
DB="${PGDATABASE:-propertyweb}"
fails=0
pass() { printf '  PASS  %s\n' "$1"; }
fail() { printf '  FAIL  %s\n' "$1"; fails=$((fails + 1)); }
warn() { printf '  WARN  %s\n' "$1"; }
check() { if eval "$2"; then pass "$1"; else fail "$1"; fi; }
https() { [[ "${1:-}" == https://* ]]; }

echo "Settings"
check "APP_PRODUCTION=true" '[ "${APP_PRODUCTION:-}" = true ]'
check "JWT_SECRET set, 32+ chars, not the dev default" \
  '[ ${#JWT_SECRET} -ge 32 ] && [[ "${JWT_SECRET:-}" != change-me-in-prod* ]]'
check "DATABASE_PASSWORD is not the default" '[ -n "${DATABASE_PASSWORD:-}" ] && [ "${DATABASE_PASSWORD}" != postgres ]'
check "BOOTSTRAP_ENABLED is off" '[ "${BOOTSTRAP_ENABLED:-false}" != true ]'
check "FRONTEND_BASE_URL uses https" 'https "${FRONTEND_BASE_URL:-}"'
check "CORS_ALLOWED_ORIGINS uses https, no localhost" \
  '[[ "${CORS_ALLOWED_ORIGINS:-}" == https://* && "${CORS_ALLOWED_ORIGINS}" != *localhost* ]]'
check "NEXT_PUBLIC_SITE_URL uses https" 'https "${NEXT_PUBLIC_SITE_URL:-}"'
[ "${OTP_DEV_ECHO:-false}" = true ] && warn "OTP_DEV_ECHO=true (ignored when APP_PRODUCTION=true; SMS/WhatsApp OTP still pending)"
[ "${MAIL_ENABLED:-false}" = true ] || warn "MAIL_ENABLED is off (email still pending; the API will not start in production until it is on)"
[ -n "${NEXT_PUBLIC_GA_ID:-}" ] || warn "NEXT_PUBLIC_GA_ID not set (no Google Analytics)"
[ -n "${NEXT_PUBLIC_WHATSAPP_BUSINESS:-}" ] || warn "NEXT_PUBLIC_WHATSAPP_BUSINESS not set (WhatsApp buttons use the CMS number)"

echo "Data"
demo=$(psql -d "$DB" -tAc "select count(*) from users where email like '%@rohanreality.test' or email like '%@test.local'" 2>/dev/null)
check "no demo/test accounts (found ${demo:-?}; scripts/remove-demo-accounts.sql)" '[ "${demo:-1}" = 0 ]'
sample=$(psql -d "$DB" -tAc "select count(*) from properties where extra_fields->>'sample' = 'true'" 2>/dev/null)
check "no sample listings (found ${sample:-?}; scripts/remove-sample-data.sql)" '[ "${sample:-1}" = 0 ]'

echo "Accounts"
for cred in "agent@mangalorehomes.local:agent12345" "seller@mangalorehomes.local:seller12345"; do
  code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$API_URL/api/auth/login" \
    -H 'Content-Type: application/json' \
    -d "{\"identifier\":\"${cred%%:*}\",\"password\":\"${cred#*:}\"}")
  check "${cred%%:*} does not accept its default password" '[ "$code" != 200 ]'
done

echo "Backups"
last=$(ls -1d "${BACKUP_DIR:-$HOME/RohanReality-backups}"/20??-??-??_???? 2>/dev/null | sort | tail -1)
check "a backup exists from the last 26 hours (${last:-none})" \
  '[ -n "$last" ] && [ $(( $(date +%s) - $(stat -f %m "$last" 2>/dev/null || stat -c %Y "$last") )) -lt 93600 ]'

echo
[ $fails = 0 ] && echo "Ready to launch." || echo "$fails item(s) to fix before launch."
exit $((fails > 0))
