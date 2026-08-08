from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List
import os
from pathlib import Path

# Get the backend directory path
BACKEND_DIR = Path(__file__).parent.parent.parent
ENV_FILE = BACKEND_DIR / ".env"

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=str(ENV_FILE) if ENV_FILE.exists() else None, case_sensitive=False, extra='allow')

    DATABASE_URL: str = "sqlite:///./visionstock.db"
    SECRET_KEY: str = "default-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000"
    UPLOAD_DIR: str = "uploads"
    EXPORT_DIR: str = "exports"
    MAX_UPLOAD_SIZE_MB: int = 10
    DETECTION_PROVIDER: str = "mock"
    HF_PROVIDER: str = "hf-inference"
    HF_MODEL: str = "facebook/detr-resnet-50"
    HF_CONFIDENCE_THRESHOLD: float = 0.50
    HF_TOKEN: str = ""
    LOCAL_ZERO_SHOT_MODEL: str = "google/owlvit-base-patch32"

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",")]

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