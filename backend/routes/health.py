from flask import Blueprint, current_app, jsonify
from ai.inference import get_detector_status
from database.db import get_db

health_bp = Blueprint("health", __name__, url_prefix="/api")


def _read_ai_status() -> dict:
    detector = current_app.extensions.get("pothole_detector")
    if detector is not None:
        return detector.status()
    return get_detector_status(current_app.config.get("YOLO_WEIGHTS_PATH"))


@health_bp.get("/health")
def health_check():
    """Verify Flask API availability, SQLite connectivity, and AI model readiness."""
    ai_status = _read_ai_status()
    ai_ready = bool(ai_status.get("model_ready"))

    try:
        conn = get_db()
        conn.execute("SELECT 1;").fetchone()
        db_status = "connected"
    except Exception as exc:
        return (
            jsonify(
                {
                    "status": "error",
                    "service": "RoadGuard AI Backend",
                    "database": "error",
                    "ai_model_loaded": ai_ready,
                    "ai_status": ai_status,
                    "error": str(exc),
                }
            ),
            500,
        )

    return (
        jsonify(
            {
                "status": "ok",
                "service": "RoadGuard AI Backend",
                "database": db_status,
                "ai_model_loaded": ai_ready,
                "ai_status": ai_status,
            }
        ),
        200,
    )
