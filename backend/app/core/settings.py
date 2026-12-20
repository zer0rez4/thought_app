from pydantic_settings import BaseSettings, SettingsConfigDict
from pathlib import Path

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[3] / ".env",
        extra='ignore'
    )

    SECRET_KEY: str
    ALGORITHM: str = 'HS256'

    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    EMAIL_TOKEN_EXPIRE_MINUTES: int = 10
    RESEND_VERIFICATION_COOLDOWN_SECONDS: int = 60
    RESEND_RESET_PASSWORD_COOLDOWN_SECONDS: int = 600
    RESEND_RESTORE_ACCOUNT_COOLDOWN_SECONDS: int = 600

    SMTP_HOST: str
    SMTP_PORT: int
    SMTP_USER: str
    SMTP_PASSWORD: str
    SMTP_FROM: str

    VERIFY_EMAIL_URL: str
    RESET_PASSWORD_URL: str
    RESTORE_ACCOUNT_URL: str

    SQLALCHEMY_DATABASE_URL: str
    TEST_SQLALCHEMY_DATABASE_URL: str | None = None

    FRONTEND_URL: str

settings = Settings()