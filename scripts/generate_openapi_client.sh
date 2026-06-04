#!/usr/bin/env bash
# Export OpenAPI spec and generate TypeScript client for apps/web
set -euo pipefail
curl -s http://localhost:8000/openapi.json -o packages/shared/openapi.json
echo "OpenAPI spec saved. Wire openapi-typescript in apps/web."
