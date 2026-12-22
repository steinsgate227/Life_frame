"""Application settings loaded from environment variables or .env."""

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = "postgresql+psycopg://lifeframe:lifeframe-local-dev@localhost:5432/lifeframe"
    storage_root: Path = Path("./data/uploads")
    max_upload_size_mb: int = 512


settings = Settings()
