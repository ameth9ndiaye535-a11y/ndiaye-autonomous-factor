"""Persistance SQLite locale pour les mesures de la ligne simulée."""
import json
import sqlite3
from pathlib import Path
from typing import Any

DB_PATH = Path(__file__).resolve().parent / "data" / "factory_history.sqlite3"


def _connect() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DB_PATH, timeout=10)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database() -> None:
    with _connect() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS production_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                payload TEXT NOT NULL
            )
            """
        )
        connection.execute(
            "CREATE INDEX IF NOT EXISTS idx_production_history_timestamp "
            "ON production_history(timestamp)"
        )


def save_snapshot(snapshot: dict[str, Any]) -> None:
    initialize_database()
    with _connect() as connection:
        connection.execute(
            "INSERT INTO production_history (timestamp, payload) VALUES (?, ?)",
            (snapshot["timestamp"], json.dumps(snapshot, ensure_ascii=False)),
        )
        # Keep the database bounded while preserving a substantial history.
        connection.execute(
            """
            DELETE FROM production_history
            WHERE id NOT IN (
                SELECT id FROM production_history ORDER BY id DESC LIMIT 10000
            )
            """
        )


def get_history(limit: int = 120) -> list[dict[str, Any]]:
    initialize_database()
    with _connect() as connection:
        rows = connection.execute(
            "SELECT payload FROM production_history ORDER BY id DESC LIMIT ?",
            (max(1, min(limit, 10000)),),
        ).fetchall()
    return [json.loads(row["payload"]) for row in reversed(rows)]


def get_latest_snapshot() -> dict[str, Any] | None:
    points = get_history(limit=1)
    return points[-1] if points else None
