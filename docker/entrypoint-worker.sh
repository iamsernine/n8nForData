#!/bin/sh
set -e

echo "[worker] Waiting for PostgreSQL..."
until python -c "
import socket
s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
s.settimeout(2)
s.connect(('postgres', 5432))
s.close()
" 2>/dev/null; do
  sleep 1
done

echo "[worker] Waiting for Redis..."
until python -c "
import socket
s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
s.settimeout(2)
s.connect(('redis', 6379))
s.close()
" 2>/dev/null; do
  sleep 1
done

echo "[worker] Starting ARQ worker..."
exec "$@"
