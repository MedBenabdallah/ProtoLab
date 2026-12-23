from pathlib import Path

from dotenv import load_dotenv
from pydantic_settings import BaseSettings

ROOT_DIR = Path(__file__).resolve().parents[2]
load_dotenv(ROOT_DIR / ".env")


def resolve_cli(configured_path: str) -> str:
    path = Path(configured_path).expanduser()
    if not path.is_absolute():
        path = ROOT_DIR / path
    return str(path) if path.is_file() else configured_path


class Settings(BaseSettings):
    HOST: str = "127.0.0.1"
    PORT: int = 8000
    FRONTEND_ORIGINS: str = (
        "http://127.0.0.1:5173,http://localhost:5173,"
        "http://127.0.0.1:4173,http://localhost:4173"
    )
    WORKSPACE_DIR: Path = ROOT_DIR / "backend" / "workspace"
    CATALOG_PATH: Path = ROOT_DIR / "shared" / "catalog.json"

    WOKWI_CLI_TOKEN: str = ""
    WOKWI_CLI_PATH: str = "wokwi-cli"
    ARDUINO_CLI_PATH: str = "arduino-cli"
    ARDUINO_FQBN: str = "arduino:avr:uno"

    LLM_MODEL: str = "gemini-3.1-flash-lite"
    GEMINI_API_KEY: str = ""
    TELEMETRY_INTERVAL_MS: int = 200
    AGENT_STEP_DELAY_MS: int = 400

    @property
    def frontend_origins(self) -> list[str]:
        return [origin.strip() for origin in self.FRONTEND_ORIGINS.split(",") if origin.strip()]

    def resolve_arduino_path(self) -> str:
        return resolve_cli(self.ARDUINO_CLI_PATH)

    def resolve_wokwi_path(self) -> str:
        return resolve_cli(self.WOKWI_CLI_PATH)


settings = Settings()
