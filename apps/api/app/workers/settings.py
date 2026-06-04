from arq.connections import RedisSettings

from app.config import settings
from app.workers.tasks import execute_workflow_task


class WorkerSettings:
    redis_settings = RedisSettings.from_dsn(settings.redis_url)
    functions = [execute_workflow_task]
    max_jobs = 4
    job_timeout = 3600
