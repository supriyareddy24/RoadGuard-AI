from flask import Blueprint, current_app, jsonify, request
from database.db import get_db, row_to_dict
from services.file_service import save_uploaded_image, validate_image_upload

reports_bp = Blueprint("reports", __name__, url_prefix="/api")


def _extract_report_payload():
    """Extract report fields from either JSON body or multipart form data."""
    if request.is_json:
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return None, "Invalid JSON payload."
        return data, None

    if request.mimetype in ("multipart/form-data", "application/x-www-form-urlencoded"):
        return request.form.to_dict(), None

    return None, "Request body must be JSON or multipart/form-data."


def _validate_report_fields(payload: dict, valid_statuses: tuple[str, ...]) -> tuple[dict, dict]:
    """Validate and normalize report text fields and status."""
    errors = {}

    reporter_name = str(payload.get("reporter_name") or "").strip()
    location = str(payload.get("location") or "").strip()
    description = str(payload.get("description") or "").strip()
    status = str(payload.get("status") or "Pending").strip() or "Pending"

    if not reporter_name:
        errors["reporter_name"] = "Reporter name is required."
    elif len(reporter_name) < 2 or len(reporter_name) > 100:
        errors["reporter_name"] = "Reporter name must be between 2 and 100 characters."

    if not location:
        errors["location"] = "Road location or area is required."
    elif len(location) < 3 or len(location) > 200:
        errors["location"] = "Location must be between 3 and 200 characters."

    if not description:
        errors["description"] = "Damage description is required."
    elif len(description) < 10 or len(description) > 1000:
        errors["description"] = "Description must be between 10 and 1000 characters."

    if status not in valid_statuses:
        errors["status"] = f"Status must be one of: {', '.join(valid_statuses)}."

    cleaned = {
        "reporter_name": reporter_name,
        "location": location,
        "description": description,
        "status": status,
    }
    return cleaned, errors


@reports_bp.get("/reports")
def list_reports():
    """Return prototype road damage reports and status counts from SQLite."""
    valid_statuses = current_app.config["VALID_REPORT_STATUSES"]
    status_filter = (request.args.get("status") or "").strip()

    if status_filter and status_filter not in valid_statuses:
        return (
            jsonify(
                {
                    "error": f"Invalid status filter. Allowed: {', '.join(valid_statuses)}."
                }
            ),
            400,
        )

    conn = get_db()

    if status_filter:
        rows = conn.execute(
            """
            SELECT id, reporter_name, location, description, image_path, status, created_at
            FROM reports
            WHERE status = ?
            ORDER BY datetime(created_at) DESC, id DESC;
            """,
            (status_filter,),
        ).fetchall()
    else:
        rows = conn.execute(
            """
            SELECT id, reporter_name, location, description, image_path, status, created_at
            FROM reports
            ORDER BY datetime(created_at) DESC, id DESC;
            """
        ).fetchall()

    counts_by_status = {status: 0 for status in valid_statuses}
    status_rows = conn.execute(
        "SELECT status, COUNT(*) AS count FROM reports GROUP BY status;"
    ).fetchall()
    for row in status_rows:
        if row["status"] in counts_by_status:
            counts_by_status[row["status"]] = row["count"]

    items = [row_to_dict(row) for row in rows]
    return (
        jsonify(
            {
                "items": items,
                "total": len(items),
                "counts_by_status": counts_by_status,
            }
        ),
        200,
    )


@reports_bp.post("/reports")
def create_report():
    """Validate and save a prototype road damage report in SQLite."""
    payload, parse_error = _extract_report_payload()
    if parse_error:
        return jsonify({"error": parse_error}), 400

    cleaned, field_errors = _validate_report_fields(
        payload,
        current_app.config["VALID_REPORT_STATUSES"],
    )
    if field_errors:
        return (
            jsonify(
                {
                    "error": "Validation failed for road report submission.",
                    "errors": field_errors,
                }
            ),
            400,
        )

    image_path = None
    uploaded_file = request.files.get("image")
    if uploaded_file and uploaded_file.filename:
        is_valid, file_error = validate_image_upload(
            uploaded_file,
            current_app.config["ALLOWED_IMAGE_EXTENSIONS"],
            current_app.config["MAX_CONTENT_LENGTH"],
        )
        if not is_valid:
            return (
                jsonify(
                    {
                        "error": file_error,
                        "errors": {"image": file_error},
                    }
                ),
                400,
            )
        image_path = save_uploaded_image(
            uploaded_file,
            current_app.config["UPLOAD_FOLDER"],
            subfolder="reports",
        )

    conn = get_db()
    cursor = conn.execute(
        """
        INSERT INTO reports (reporter_name, location, description, image_path, status)
        VALUES (?, ?, ?, ?, ?);
        """,
        (
            cleaned["reporter_name"],
            cleaned["location"],
            cleaned["description"],
            image_path,
            cleaned["status"],
        ),
    )
    conn.commit()

    created_row = conn.execute(
        """
        SELECT id, reporter_name, location, description, image_path, status, created_at
        FROM reports
        WHERE id = ?;
        """,
        (cursor.lastrowid,),
    ).fetchone()

    return (
        jsonify(
            {
                "message": "Road damage report saved as a prototype record.",
                "item": row_to_dict(created_row),
            }
        ),
        201,
    )
