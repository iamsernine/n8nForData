#!/bin/sh
set -e

echo "[api] Waiting for PostgreSQL at postgres:5432..."
until python -c "
import socket
s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
s.settimeout(2)
s.connect(('postgres', 5432))
s.close()
" 2>/dev/null; do
  sleep 1
done
echo "[api] PostgreSQL is up."

echo "[api] Running database migrations..."
alembic upgrade head

echo "[api] Starting: $*"
exec "$@"
