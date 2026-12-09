import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


def _resolve_path(raw_path: str, default_relative: str) -> Path:
    value = (raw_path or default_relative).strip()
    candidate = Path(value)
    if candidate.is_absolute():
        return candidate
    return (BASE_DIR / candidate).resolve()


def _parse_cors_origins(raw_origins: str) -> list[str]:
    origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]
    return origins or ["http://localhost:5173", "http://127.0.0.1:5173"]


class Config:
    """Environment-driven Flask configuration for RoadGuard AI backend."""

    BASE_DIR = BASE_DIR
    HOST = os.getenv("FLASK_HOST", "127.0.0.1")
    PORT = int(os.getenv("FLASK_PORT", "5000"))
    DEBUG = os.getenv("FLASK_DEBUG", "0") == "1"

    DATABASE_PATH = str(
        _resolve_path(os.getenv("DATABASE_PATH", ""), "database/roadguard.db")
    )
    UPLOAD_FOLDER = str(
        _resolve_path(os.getenv("UPLOAD_FOLDER", ""), "uploads")
    )

    MAX_UPLOAD_MB = int(os.getenv("MAX_CONTENT_LENGTH_MB", "10"))
    MAX_CONTENT_LENGTH = MAX_UPLOAD_MB * 1024 * 1024

    ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png"}
    ALLOWED_UPLOAD_SUBFOLDERS = {"detections", "reports"}
    VALID_REPORT_STATUSES = ("Pending", "Under Review", "Resolved")
    YOLO_WEIGHTS_PATH = str(
        _resolve_path(os.getenv("YOLO_WEIGHTS_PATH", ""), "../ai/weights/best.pt")
    )
    YOLO_CONFIDENCE_THRESHOLD = float(
        os.getenv("YOLO_CONFIDENCE_THRESHOLD", "0.25")
    )
    CORS_ORIGINS = _parse_cors_origins(
        os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
    )
