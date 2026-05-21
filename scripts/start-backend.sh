#!/usr/bin/env bash
# Start the Spring Boot backend with admin bootstrap enabled.
#
# Prerequisites:
#   - PostgreSQL running on localhost:5432
#   - Database "propertyweb" created:  createdb propertyweb
#   - Java 17+
#
# Usage:
#   ./scripts/start-backend.sh
#
# This creates an admin account on first run:
#   Email:    admin@mangalorehomes.local
#   Password: MangaloreAdmin2025!
#
# Change these values via environment variables if desired.

set -euo pipefail
cd "$(dirname "$0")/../backend"

export BOOTSTRAP_ENABLED="${BOOTSTRAP_ENABLED:-true}"
export BOOTSTRAP_ADMIN_EMAIL="${BOOTSTRAP_ADMIN_EMAIL:-admin@mangalorehomes.local}"
export BOOTSTRAP_ADMIN_PASSWORD="${BOOTSTRAP_ADMIN_PASSWORD:-MangaloreAdmin2025!}"

echo "Starting Spring Boot backend..."
echo "  Admin email:    $BOOTSTRAP_ADMIN_EMAIL"
echo "  Bootstrap:      $BOOTSTRAP_ENABLED"
echo ""

./mvnw spring-boot:run
