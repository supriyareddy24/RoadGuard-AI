from pathlib import Path
import uuid
from flask import Blueprint, current_app, jsonify, request
from werkzeug.utils import secure_filename
from ai.inference import ModelUnavailableError
from database.db import get_db, row_to_dict
from services.file_service import ensure_upload_dirs, validate_image_upload

detect_bp = Blueprint("detect", __name__, url_prefix="/api")


@detect_bp.post("/detect")
def detect_potholes():
    """Validate an uploaded road image, run real YOLO inference, and store results in SQLite."""
    uploaded_file = request.files.get("image")
    is_valid, file_error = validate_image_upload(
        uploaded_file,
        current_app.config["ALLOWED_IMAGE_EXTENSIONS"],
        current_app.config["MAX_CONTENT_LENGTH"],
    )
    if not is_valid:
        return jsonify({"error": file_error}), 400

    detector = current_app.extensions.get("pothole_detector")
    if detector is None:
        return (
            jsonify(
                {
                    "error": "AI pothole detector is not initialized.",
                    "ai_model_loaded": False,
                }
            ),
            503,
        )

    status = detector.status()
    if not status["model_ready"]:
        return (
            jsonify(
                {
                    "error": "AI pothole detection model is unavailable.",
                    "reason": status.get("reason")
                    or "Trained YOLO model weights or AI dependencies are missing.",
                    "ai_model_loaded": False,
                }
            ),
            503,
        )

    dirs = ensure_upload_dirs(current_app.config["UPLOAD_FOLDER"])
    safe_original = secure_filename(uploaded_file.filename or "road.jpg") or "road.jpg"
    ext = Path(safe_original).suffix.lower() or ".jpg"
    stem = Path(safe_original).stem[:40] or "road"
    token = uuid.uuid4().hex[:12]

    temp_input_path = dirs["detections"] / f"{token}_input_{stem}{ext}"
    annotated_filename = f"{token}_annotated_{stem}{ext}"
    annotated_relative_path = f"detections/{annotated_filename}"
    annotated_full_path = dirs["detections"] / annotated_filename

    try:
        uploaded_file.save(temp_input_path)
        result = detector.predict(
            image_path=temp_input_path,
            output_annotated_path=annotated_full_path,
        )
    except ModelUnavailableError as exc:
        return (
            jsonify(
                {
                    "error": "AI pothole detection model is unavailable.",
                    "reason": str(exc),
                    "ai_model_loaded": False,
                }
            ),
            503,
        )
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    finally:
        if temp_input_path.is_file():
            temp_input_path.unlink()

    conn = get_db()
    cursor = conn.execute(
        """
        INSERT INTO detections (
            original_filename,
            pothole_count,
            average_confidence,
            annotated_image_path
        )
        VALUES (?, ?, ?, ?);
        """,
        (
            safe_original,
            result["pothole_count"],
            result["average_confidence"],
            annotated_relative_path,
        ),
    )
    conn.commit()

    created_row = conn.execute(
        """
        SELECT id, original_filename, pothole_count, average_confidence,
               annotated_image_path, created_at
        FROM detections
        WHERE id = ?;
        """,
        (cursor.lastrowid,),
    ).fetchone()

    item = row_to_dict(created_row)
    annotated_url = f"/api/uploads/{annotated_relative_path}"
    if item is not None:
        item["annotated_image_url"] = annotated_url

    return (
        jsonify(
            {
                "message": "Pothole detection completed.",
                "item": item,
                "detections": result["detections"],
                "pothole_count": result["pothole_count"],
                "average_confidence": result["average_confidence"],
                "annotated_image_path": annotated_relative_path,
                "annotated_image_url": annotated_url,
                "image_width": result["image_width"],
                "image_height": result["image_height"],
            }
        ),
        201,
    )
