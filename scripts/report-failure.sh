#!/usr/bin/env bash
# usage: report-failure.sh <ErrorName> <message>
source /opt/arkalon/arkalon-sentinel/logwatch.env
curl -fsS -m 10 -X POST "${SENTINEL_URL}/api/internal/ingest" \
  -H "x-internal-secret: ${INTERNAL_SERVICE_SECRET}" \
  -H "Content-Type: application/json" \
  -d "{\"appSlug\":\"ops\",\"source\":\"ops\",\"level\":\"fatal\",\"name\":\"$1\",\"message\":\"$2\"}" || true