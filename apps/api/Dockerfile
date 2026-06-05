# Build from repository root:
#   docker build -f apps/api/Dockerfile .
FROM python:3.11-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

COPY apps/api/pyproject.toml apps/api/README.md ./
COPY apps/api/app ./app
RUN pip install --no-cache-dir .

COPY apps/api/alembic.ini ./
COPY apps/api/alembic ./alembic
COPY packages/shared /packages/shared

COPY docker/entrypoint-api.sh /entrypoint-api.sh
COPY docker/entrypoint-worker.sh /entrypoint-worker.sh
# Strip Windows CRLF so exec does not fail with "no such file or directory"
RUN sed -i 's/\r$//' /entrypoint-api.sh /entrypoint-worker.sh \
    && chmod +x /entrypoint-api.sh /entrypoint-worker.sh

ENV DATAFLOW_NODE_CATALOG_PATH=/packages/shared/node-catalog.v1.json
ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1

EXPOSE 8000

ENTRYPOINT ["/entrypoint-api.sh"]
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
