from flask import Blueprint, current_app, jsonify, request
from database.db import get_db, row_to_dict
from services.file_service import delete_stored_file

history_bp = Blueprint("history", __name__, url_prefix="/api")


@history_bp.get("/history")
def list_history():
    """Return detection history records from SQLite with optional search/filter."""
    search = (request.args.get("search") or "").strip()
    min_potholes_raw = request.args.get("min_potholes")
    limit_raw = request.args.get("limit")

    clauses = []
    params = []

    if search:
        clauses.append("(original_filename LIKE ? OR created_at LIKE ?)")
        like_term = f"%{search}%"
        params.extend([like_term, like_term])

    if min_potholes_raw is not None and min_potholes_raw != "":
        try:
            min_potholes = int(min_potholes_raw)
            if min_potholes < 0:
                raise ValueError
        except ValueError:
            return jsonify({"error": "min_potholes must be a non-negative integer."}), 400
        clauses.append("pothole_count >= ?")
        params.append(min_potholes)

    limit_clause = ""
    if limit_raw is not None and limit_raw != "":
        try:
            limit_val = int(limit_raw)
            if limit_val < 1 or limit_val > 200:
                raise ValueError
        except ValueError:
            return jsonify({"error": "limit must be an integer between 1 and 200."}), 400
        limit_clause = "LIMIT ?"
        params.append(limit_val)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    query = f"""
        SELECT id, original_filename, pothole_count, average_confidence,
               annotated_image_path, created_at
        FROM detections
        {where_sql}
        ORDER BY datetime(created_at) DESC, id DESC
        {limit_clause};
    """

    conn = get_db()
    rows = conn.execute(query, params).fetchall()
    items = [row_to_dict(row) for row in rows]

    return jsonify({"items": items, "total": len(items)}), 200


@history_bp.get("/history/<int:record_id>")
def get_history_record(record_id: int):
    """Return a single detection history record by ID."""
    conn = get_db()
    row = conn.execute(
        """
        SELECT id, original_filename, pothole_count, average_confidence,
               annotated_image_path, created_at
        FROM detections
        WHERE id = ?;
        """,
        (record_id,),
    ).fetchone()

    if row is None:
        return jsonify({"error": "Detection record not found."}), 404

    return jsonify({"item": row_to_dict(row)}), 200


@history_bp.delete("/history/<int:record_id>")
def delete_history_record(record_id: int):
    """Delete a detection record by ID and remove any stored annotated image."""
    conn = get_db()
    row = conn.execute(
        "SELECT id, annotated_image_path FROM detections WHERE id = ?;",
        (record_id,),
    ).fetchone()

    if row is None:
        return jsonify({"error": "Detection record not found."}), 404

    conn.execute("DELETE FROM detections WHERE id = ?;", (record_id,))
    conn.commit()

    delete_stored_file(
        row["annotated_image_path"],
        current_app.config["UPLOAD_FOLDER"],
    )

    return (
        jsonify(
            {
                "message": "Detection record deleted.",
                "deleted_id": record_id,
            }
        ),
        200,
    )
