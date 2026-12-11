from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_env: str = "development"
    database_url: str = "sqlite:///./resqnet.db"
    jwt_secret_key: str = "local-development-only-change-before-deploying"
    jwt_access_token_minutes: int = 60
    cors_origins: list[str] = ["http://localhost:5174", "http://127.0.0.1:5174"]
    gemini_api_key: str | None = None
    gemini_model: str = "gemini-3.8-flash"
    enable_gemini_analysis: bool = False
    upload_directory: str = "./uploads"
    max_upload_bytes: int = 5 * 1024 * 1024

    @field_validator("database_url", mode="before")
    @classmethod
    def normalize_postgres_url(cls, value: str) -> str:
        if value.startswith("postgresql://"):
            return value.replace("postgresql://", "postgresql+psycopg://", 1)
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()