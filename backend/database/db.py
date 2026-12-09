import sqlite3
from pathlib import Path
from flask import current_app, g


SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS detections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    original_filename TEXT NOT NULL,
    pothole_count INTEGER NOT NULL DEFAULT 0,
    average_confidence REAL,
    annotated_image_path TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reporter_name TEXT NOT NULL,
    location TEXT NOT NULL,
    description TEXT NOT NULL,
    image_path TEXT,
    status TEXT NOT NULL DEFAULT 'Pending'
        CHECK (status IN ('Pending', 'Under Review', 'Resolved')),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
"""


def get_connection(db_path: str) -> sqlite3.Connection:
    """Open a SQLite connection configured with dictionary-style row access."""
    Path(db_path).parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db(db_path: str) -> None:
    """Initialize required SQLite tables if they do not already exist."""
    conn = get_connection(db_path)
    try:
        conn.executescript(SCHEMA_SQL)
        conn.commit()
    finally:
        conn.close()


def get_db() -> sqlite3.Connection:
    """Return the per-request SQLite connection, creating it on first use."""
    if "db_conn" not in g:
        g.db_conn = get_connection(current_app.config["DATABASE_PATH"])
    return g.db_conn


def close_db(_exception=None) -> None:
    """Close the per-request SQLite connection at the end of the request."""
    conn = g.pop("db_conn", None)
    if conn is not None:
        conn.close()


def row_to_dict(row: sqlite3.Row | None) -> dict | None:
    """Convert a sqlite3.Row object into a JSON-serializable dict."""
    if row is None:
        return None
    return dict(row)
