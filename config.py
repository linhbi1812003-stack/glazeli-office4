from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"

_PLACEHOLDER_KEYS = {"", "your_api_key_here", "your-api-key", "changeme", "sk-xxxx"}


class Settings(BaseSettings):
    openai_api_key: str = ""
    openai_model: str = "gpt-5"
    openai_timeout_seconds: float = 120.0
    enable_web_search: bool = False
    demo_mode: bool = True
    host: str = "127.0.0.1"
    port: int = 8000
    database_path: str = "data/glazeli.db"
    # Live AI Mode: how many Founder tasks may call the API at the same time.
    max_concurrent_live_tasks: int = 2
    # Cost ceiling: OpenAI calls allowed per UTC day (every call is logged in the usage_log table)
    max_daily_api_calls: int = 200

    model_config = SettingsConfigDict(env_file=BASE_DIR / ".env", extra="ignore", case_sensitive=False)

    @property
    def has_api_key(self) -> bool:
        """True only for a real key — the .env.example placeholder does not count."""
        key = (self.openai_api_key or "").strip().strip('"').strip("'")
        return key.lower() not in _PLACEHOLDER_KEYS

    @property
    def db_file(self) -> Path:
        """Database path resolved against the project folder, not the shell's cwd."""
        p = Path(self.database_path)
        return p if p.is_absolute() else BASE_DIR / p


settings = Settings()
