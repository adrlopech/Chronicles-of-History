"""Channel settings for Chronicles V2, read from `.env` in the project root."""
import logging
from pathlib import Path

from dotenv import load_dotenv
from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent.parent
ENV_FILE = BASE_DIR / ".env"

if ENV_FILE.is_file():
    load_dotenv(dotenv_path=ENV_FILE, override=True)
else:
    logger.warning("No .env file found at %s. Relying on system environment variables.", ENV_FILE)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=str(ENV_FILE), env_file_encoding="utf-8", extra="ignore")

    BASE_DIR: Path = BASE_DIR

    # The one-minute rule (monetisation): no video under this length is uploaded. Checked again in services/youtube.py.
    FLOOR_SECONDS: float = 61.0
    MAX_VIDEO_SECONDS: float = 180.0

    # ElevenLabs (tools/tts.py reads these too)
    ELEVENLABS_API_KEY: str = ""
    ELEVENLABS_VOICE_ID: str = ""

    # YouTube OAuth and upload
    YOUTUBE_TOKEN_PATH: str = "token.json"
    YOUTUBE_CLIENT_SECRETS_PATH: str = "client_secrets.json"
    YOUTUBE_PRIVACY_STATUS: str = "public"
    YOUTUBE_CATEGORY_ID: str = "27"  # Education (history)
    YOUTUBE_CHANNEL_ID: str = "UCgD3S0sVUW-HWYm9b8PiRRA"  # @chroniclesofhistorytv: an upload with a token of any other channel is refused

    def resolve_token_path(self) -> Path:
        """token.json: the configured path, else data/, the root or tokens/."""
        p = Path(self.YOUTUBE_TOKEN_PATH)
        if not p.is_absolute():
            p = self.BASE_DIR / p
        if not p.is_file():
            for fb in (self.BASE_DIR / "data" / "token.json", self.BASE_DIR / "token.json", self.BASE_DIR / "tokens" / "token.json"):
                if fb.is_file():
                    return fb
        return p

    def resolve_client_secrets_path(self) -> Path:
        p = Path(self.YOUTUBE_CLIENT_SECRETS_PATH)
        if not p.is_absolute():
            p = self.BASE_DIR / p
        if not p.is_file():
            for fb in (self.BASE_DIR / "data" / "client_secrets.json", self.BASE_DIR / "client_secrets.json", self.BASE_DIR / "tokens" / "client_secret.json"):
                if fb.is_file():
                    return fb
        return p


settings = Settings()
