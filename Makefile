.PHONY: up down build logs ps restart clean prod migrate shell-api shell-web

# Development — hot reload via bind mounts
up:
	docker compose up -d

build:
	docker compose build

down:
	docker compose down

logs:
	docker compose logs -f

ps:
	docker compose ps

restart:
	docker compose restart

clean:
	docker compose down -v --remove-orphans

# Production images (no dev volumes)
prod:
	docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d

prod-down:
	docker compose -f docker-compose.yml -f docker-compose.prod.yml down

# Run migrations inside api container
migrate:
	docker compose exec api alembic upgrade head

shell-api:
	docker compose exec api bash

shell-web:
	docker compose exec web sh

# Local (outside Docker)
api-local:
	cd apps/api && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

web-local:
	cd apps/web && npm run dev

test-api:
	docker compose exec api pytest tests/unit -v
