from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List
import os
from pathlib import Path

# Get the backend directory path
BACKEND_DIR = Path(__file__).parent.parent.parent
ENV_FILE = BACKEND_DIR / ".env"

_debug_env = os.environ.get("DEBUG", "").strip().lower()
if _debug_env in {"", "release", "false", "0", "no", "off"}:
    os.environ["DEBUG"] = "False"
elif _debug_env in {"1", "true", "yes", "on"}:
    os.environ["DEBUG"] = "True"

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=str(ENV_FILE) if ENV_FILE.exists() else None, case_sensitive=False, extra='allow')

    DATABASE_URL: str = "sqlite:///./visionstock.db"
    SECRET_KEY: str = "default-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173,http://127.0.0.1:3000"
    UPLOAD_DIR: str = "uploads"
    EXPORT_DIR: str = "exports"
    MAX_UPLOAD_SIZE_MB: int = 10
    DETECTION_PROVIDER: str = "mock"
    HF_PROVIDER: str = "hf-inference"
    HF_MODEL: str = "facebook/detr-resnet-50"
    HF_CONFIDENCE_THRESHOLD: float = 0.50
    HF_TOKEN: str = ""
    LOCAL_ZERO_SHOT_MODEL: str = "google/owlvit-base-patch32"
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o"
    ANTHROPIC_API_KEY: str = ""
    ANTHROPIC_MODEL: str = "claude-3-5-haiku-20241022"
    GROK_API_KEY: str = ""
    GROK_MODEL: str = "grok-4.5"
    SUPABASE_URL: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    SUPABASE_STORAGE_BUCKET: str = "visionstock-images"
    STORAGE_PROVIDER: str = "supabase"

    @property
    def database_url(self) -> str:
        if self.DATABASE_URL.startswith("postgres://"):
            return "postgresql+psycopg://" + self.DATABASE_URL[len("postgres://"):]
        if self.DATABASE_URL.startswith("postgresql://"):
            return "postgresql+psycopg://" + self.DATABASE_URL[len("postgresql://"):]
        return self.DATABASE_URL

    @property
    def cors_origins_list(self) -> List[str]:
        origins = [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]
        if self.DEBUG or self.ENVIRONMENT == "development":
            origins.append("*")
        return origins

    @property
    def upload_dir(self) -> str:
        p = Path(self.UPLOAD_DIR)
        if not p.is_absolute():
            p = BACKEND_DIR / self.UPLOAD_DIR
        return str(p)

    @property
    def export_dir(self) -> str:
        p = Path(self.EXPORT_DIR)
        if not p.is_absolute():
            p = BACKEND_DIR / self.EXPORT_DIR
        return str(p)


settings = Settings()
