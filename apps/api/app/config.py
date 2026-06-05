import os

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_prefix="DATAFLOW_",
        extra="ignore",
    )

    env: str = "development"
    database_url: str = "postgresql+asyncpg://dataflow:dataflow@postgres:5432/dataflow"
    database_url_sync: str = "postgresql+psycopg2://dataflow:dataflow@postgres:5432/dataflow"
    redis_url: str = "redis://redis:6379/0"

    s3_endpoint: str = "http://minio:9000"
    node_catalog_path: str | None = None
    s3_access_key: str = "dataflow"
    s3_secret_key: str = "dataflowsecret"
    s3_bucket: str = "dataflow-artifacts"
    s3_region: str = "us-east-1"

    jwt_secret: str = "dev-secret-change-in-production-32bytes!!"
    jwt_access_expire_minutes: int = 480
    jwt_refresh_expire_days: int = 30

    cors_origins: str = "http://127.0.0.1:3000,http://localhost:3000"
    public_api_url: str | None = None
    max_upload_mb: int = 100
    max_rows: int = 2_000_000
    data_dir: str = "./data"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",")]


settings = Settings()
