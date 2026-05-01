import os
from pathlib import Path
from dotenv import load_dotenv
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List, Optional

# Absolute path to .env (backend/.env)
env_path = Path(__file__).parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

print(f"Loading .env from: {env_path}")
# print(f"GEMINI_API_KEYS raw: {repr(os.getenv('GEMINI_API_KEYS'))}")

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=env_path, extra="ignore")
    
    # MongoDB
    mongodb_uri: str
    mongodb_db: str = "ayvana"

    # JWT
    secret_key: str
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    # Whisper model size
    whisper_model_size: str = "base"

    # File storage
    upload_dir: str = "app/static/uploads"
    static_dir: str = "app/static"
    static_url: str = "/static"

    # Image filter (optional)
    enable_image_filter: bool = True

    # Model paths (optional)
    derma_model_efficientnet: Optional[str] = None
    derma_model_densenet: Optional[str] = None
    agri_model_efficientnet: Optional[str] = None
    agri_model_inception: Optional[str] = None

    @property
    def gemini_api_keys(self) -> List[str]:
        """Return the list of API keys by reading from environment."""
        keys_str = os.getenv("GEMINI_API_KEYS", "")
        if not keys_str:
            return []
        return [key.strip() for key in keys_str.split(",") if key.strip()]

settings = Settings()
print(f"settings.gemini_api_keys = {settings.gemini_api_keys}")