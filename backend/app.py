from pathlib import Path
import sys

BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent
for path_entry in (str(BACKEND_DIR), str(PROJECT_ROOT)):
    if path_entry not in sys.path:
        sys.path.insert(0, path_entry)

from flask import Flask, jsonify
from flask_cors import CORS
from ai.inference import PotholeDetector
from config import Config
from database.db import close_db, init_db
from routes.analytics import analytics_bp
from routes.detect import detect_bp
from routes.health import health_bp
from routes.history import history_bp
from routes.reports import reports_bp
from routes.uploads import uploads_bp
from services.file_service import ensure_upload_dirs


def create_app(config_override: dict | None = None) -> Flask:
    """Create and configure the RoadGuard AI Flask application."""
    app = Flask(__name__)
    app.config.from_object(Config)

    if config_override:
        app.config.update(config_override)

    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
    )

    ensure_upload_dirs(app.config["UPLOAD_FOLDER"])
    init_db(app.config["DATABASE_PATH"])
    app.teardown_appcontext(close_db)

    app.extensions["pothole_detector"] = PotholeDetector(
        weights_path=app.config["YOLO_WEIGHTS_PATH"],
        conf_threshold=app.config["YOLO_CONFIDENCE_THRESHOLD"],
    )

    app.register_blueprint(health_bp)
    app.register_blueprint(detect_bp)
    app.register_blueprint(history_bp)
    app.register_blueprint(reports_bp)
    app.register_blueprint(analytics_bp)
    app.register_blueprint(uploads_bp)

    _register_error_handlers(app)
    return app


def _register_error_handlers(app: Flask) -> None:
    """Ensure API errors always return consistent JSON payloads."""

    @app.errorhandler(400)
    def handle_bad_request(error):
        return jsonify({"error": str(error.description or "Bad request.")}), 400

    @app.errorhandler(404)
    def handle_not_found(_error):
        return jsonify({"error": "Requested resource or endpoint was not found."}), 404

    @app.errorhandler(405)
    def handle_method_not_allowed(_error):
        return jsonify({"error": "HTTP method is not allowed for this endpoint."}), 405

    @app.errorhandler(413)
    def handle_payload_too_large(_error):
        max_mb = app.config.get("MAX_UPLOAD_MB", 10)
        return (
            jsonify({"error": f"Uploaded file exceeds the {max_mb} MB size limit."}),
            413,
        )

    @app.errorhandler(500)
    def handle_internal_error(_error):
        return jsonify({"error": "An internal server error occurred."}), 500


app = create_app()


if __name__ == "__main__":
    app.run(
        host=app.config["HOST"],
        port=app.config["PORT"],
        debug=app.config["DEBUG"],
    )
