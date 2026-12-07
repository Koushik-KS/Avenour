from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    mongodb_uri: str = "mongodb://localhost:27017"
    mongodb_database: str = "avenour"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    frontend_url: str = "http://localhost:5173"
    jwt_secret: str = ""
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60
    cookie_name: str = "avenour_access_token"
    app_name: str = "AVENOUR API"
    app_version: str = "2.0.0"

    def validate_startup(self) -> List[str]:
        """Validate required configuration at startup and return non-fatal warnings."""
        errors: List[str] = []
        warnings: List[str] = []

        if not self.mongodb_uri or not self.mongodb_uri.strip():
            errors.append("MONGODB_URI is required in backend/.env")
        if not self.mongodb_database or not self.mongodb_database.strip():
            errors.append("MONGODB_DATABASE is required in backend/.env")
        if (
            not self.jwt_secret
            or not self.jwt_secret.strip()
            or self.jwt_secret.strip() == "replace_with_a_secure_random_secret"
            or len(self.jwt_secret.strip()) < 16
        ):
            errors.append(
                "JWT_SECRET must be configured in backend/.env with at least 16 characters."
            )
        if self.jwt_expire_minutes <= 0:
            errors.append("JWT_EXPIRE_MINUTES must be a positive integer.")

        if errors:
            raise RuntimeError("Configuration error: " + " | ".join(errors))

        if (
            not self.gemini_api_key
            or not self.gemini_api_key.strip()
            or self.gemini_api_key.strip() == "your_gemini_api_key"
        ):
            warnings.append(
                "GEMINI_API_KEY is missing or placeholder; AI endpoints will return a configuration error until set."
            )
        return warnings


settings = Settings()
