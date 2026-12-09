from flask import Blueprint, current_app, jsonify
from database.db import get_db

analytics_bp = Blueprint("analytics", __name__, url_prefix="/api")


@analytics_bp.get("/analytics")
def get_analytics():
    """Compute detection and report analytics strictly from SQLite records."""
    conn = get_db()

    detection_summary = conn.execute(
        """
        SELECT
            COUNT(*) AS total_images,
            COALESCE(SUM(pothole_count), 0) AS total_potholes,
            AVG(average_confidence) AS average_confidence
        FROM detections;
        """
    ).fetchone()

    total_reports_row = conn.execute(
        "SELECT COUNT(*) AS total_reports FROM reports;"
    ).fetchone()

    daily_rows = conn.execute(
        """
        SELECT
            substr(created_at, 1, 10) AS date,
            COUNT(*) AS images_analyzed,
            COALESCE(SUM(pothole_count), 0) AS potholes_detected
        FROM detections
        GROUP BY substr(created_at, 1, 10)
        ORDER BY date ASC;
        """
    ).fetchall()

    confidence_row = conn.execute(
        """
        SELECT
            COALESCE(SUM(CASE WHEN average_confidence < 0.5 THEN 1 ELSE 0 END), 0) AS b0_50,
            COALESCE(SUM(CASE WHEN average_confidence >= 0.5 AND average_confidence < 0.7 THEN 1 ELSE 0 END), 0) AS b50_70,
            COALESCE(SUM(CASE WHEN average_confidence >= 0.7 AND average_confidence < 0.85 THEN 1 ELSE 0 END), 0) AS b70_85,
            COALESCE(SUM(CASE WHEN average_confidence >= 0.85 THEN 1 ELSE 0 END), 0) AS b85_100
        FROM detections
        WHERE average_confidence IS NOT NULL;
        """
    ).fetchone()

    valid_statuses = current_app.config["VALID_REPORT_STATUSES"]
    report_status_counts = {status: 0 for status in valid_statuses}
    status_rows = conn.execute(
        "SELECT status, COUNT(*) AS count FROM reports GROUP BY status;"
    ).fetchall()
    for row in status_rows:
        if row["status"] in report_status_counts:
            report_status_counts[row["status"]] = row["count"]

    avg_conf = detection_summary["average_confidence"]
    rounded_avg = round(float(avg_conf), 4) if avg_conf is not None else None

    return (
        jsonify(
            {
                "summary": {
                    "total_images": detection_summary["total_images"],
                    "total_potholes": detection_summary["total_potholes"],
                    "total_reports": total_reports_row["total_reports"],
                    "average_confidence": rounded_avg,
                },
                "daily_detections": [
                    {
                        "date": row["date"],
                        "images_analyzed": row["images_analyzed"],
                        "potholes_detected": row["potholes_detected"],
                    }
                    for row in daily_rows
                ],
                "confidence_distribution": [
                    {"range": "0-50%", "count": confidence_row["b0_50"]},
                    {"range": "50-70%", "count": confidence_row["b50_70"]},
                    {"range": "70-85%", "count": confidence_row["b70_85"]},
                    {"range": "85-100%", "count": confidence_row["b85_100"]},
                ],
                "report_status_counts": report_status_counts,
            }
        ),
        200,
    )
