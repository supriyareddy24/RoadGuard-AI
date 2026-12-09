from pathlib import Path, PurePosixPath
from flask import Blueprint, current_app, jsonify, request, send_from_directory

uploads_bp = Blueprint("uploads", __name__, url_prefix="/api")


@uploads_bp.get("/uploads/<path:relative_path>")
def serve_uploaded_image(relative_path: str):
    """Safely serve saved detection or report images within UPLOAD_FOLDER."""
    if not relative_path or "\x00" in relative_path or "\\" in relative_path:
        return jsonify({"error": "Invalid image path."}), 400

    posix_path = PurePosixPath(relative_path)
    parts = posix_path.parts
    if not parts or any(part in ("", ".", "..") for part in parts) or posix_path.is_absolute():
        return jsonify({"error": "Access outside uploads directory is forbidden."}), 403

    allowed_subfolders = current_app.config.get(
        "ALLOWED_UPLOAD_SUBFOLDERS", {"detections", "reports"}
    )
    if len(parts) < 2 or parts[0] not in allowed_subfolders:
        return jsonify({"error": "Access outside designated upload folders is forbidden."}), 403

    upload_root = Path(current_app.config["UPLOAD_FOLDER"]).resolve()
    target_path = (upload_root / Path(*parts)).resolve()

    try:
        target_path.relative_to(upload_root)
    except ValueError:
        return jsonify({"error": "Access outside uploads directory is forbidden."}), 403

    allowed_exts = current_app.config.get(
        "ALLOWED_IMAGE_EXTENSIONS", {".jpg", ".jpeg", ".png"}
    )
    if target_path.suffix.lower() not in allowed_exts:
        return jsonify({"error": "Requested file type is not permitted."}), 403

    if not target_path.is_file():
        return jsonify({"error": "Requested image was not found."}), 404

    as_attachment = request.args.get("download") == "1"
    return send_from_directory(
        target_path.parent,
        target_path.name,
        as_attachment=as_attachment,
    )
