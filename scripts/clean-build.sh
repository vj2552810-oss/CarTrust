#!/usr/bin/env bash
#
# CarTrust clean production build.
#
# Server Action IDs are content hashes that only exist inside one build output.
# Deployments break with "Server Action <id> was not found on the server" when a
# build is produced while an older server is still running, or when a new .next
# directory is written underneath a live process. This script guarantees a clean,
# single-build, single-instance deployment.
#
# Usage:
#   bash scripts/clean-build.sh            # clean build only
#   bash scripts/clean-build.sh --start    # clean build then start production server
#
set -euo pipefail

cd "$(dirname "$0")/.."

PORT_TO_USE="${PORT:-3000}"

echo "==> Stopping any process listening on port ${PORT_TO_USE} (avoids mixed builds)"
if command -v lsof >/dev/null 2>&1; then
  PIDS="$(lsof -ti tcp:"${PORT_TO_USE}" 2>/dev/null || true)"
  if [ -n "${PIDS}" ]; then
    echo "    killing: ${PIDS}"
    # shellcheck disable=SC2086
    kill ${PIDS} 2>/dev/null || true
    sleep 2
  fi
fi

echo "==> Removing stale build output"
rm -rf .next
rm -rf node_modules/.cache

echo "==> Verifying DATABASE_URL is set"
if [ -z "${DATABASE_URL:-}" ]; then
  echo "    ERROR: DATABASE_URL is not set. Copy .env.example to .env and configure PostgreSQL." >&2
  exit 1
fi
echo "    DATABASE_URL is configured."

echo "==> Type generation"
npx next typegen

echo "==> TypeScript check"
npx tsc --noEmit

echo "==> Production build"
npm run build

echo "==> Build output"
if [ -f .next/BUILD_ID ]; then
  echo "    BUILD_ID: $(cat .next/BUILD_ID)"
else
  echo "    ERROR: .next/BUILD_ID missing — build did not complete cleanly." >&2
  exit 1
fi

if [ "${1:-}" = "--start" ]; then
  echo "==> Starting production server on port ${PORT_TO_USE}"
  exec npx next start -p "${PORT_TO_USE}"
fi

echo "==> Clean build complete. Start with: PORT=${PORT_TO_USE} npx next start -p ${PORT_TO_USE}"
