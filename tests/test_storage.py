import sqlite3

from backend import storage


def _snapshot(timestamp: str) -> dict[str, str]:
    return {"timestamp": timestamp, "value": timestamp}


def test_initialize_database_creates_schema(monkeypatch, tmp_path):
    database_path = tmp_path / "factory_history.sqlite3"
    monkeypatch.setattr(storage, "DB_PATH", database_path)

    storage.initialize_database()
    storage.initialize_database()

    with sqlite3.connect(database_path) as connection:
        tables = connection.execute(
            "SELECT name FROM sqlite_master WHERE type = 'table'"
        ).fetchall()
        indexes = connection.execute(
            "SELECT name FROM sqlite_master WHERE type = 'index'"
        ).fetchall()

    assert ("production_history",) in tables
    assert ("idx_production_history_timestamp",) in indexes


def test_save_snapshot_records_snapshot(monkeypatch, tmp_path):
    monkeypatch.setattr(storage, "DB_PATH", tmp_path / "history.sqlite3")
    snapshot = _snapshot("2026-01-01T10:00:00+00:00")

    storage.save_snapshot(snapshot)

    assert storage.get_history() == [snapshot]


def test_get_history_returns_latest_items_in_chronological_order(
    monkeypatch, tmp_path
):
    monkeypatch.setattr(storage, "DB_PATH", tmp_path / "history.sqlite3")
    snapshots = [_snapshot(f"2026-01-01T10:00:0{second}+00:00")
                 for second in range(3)]
    for snapshot in snapshots:
        storage.save_snapshot(snapshot)

    assert storage.get_history(limit=2) == snapshots[1:]


def test_get_latest_snapshot_returns_none_then_latest(monkeypatch, tmp_path):
    monkeypatch.setattr(storage, "DB_PATH", tmp_path / "history.sqlite3")
    assert storage.get_latest_snapshot() is None

    first = _snapshot("2026-01-01T10:00:00+00:00")
    latest = _snapshot("2026-01-01T10:00:01+00:00")
    storage.save_snapshot(first)
    storage.save_snapshot(latest)

    assert storage.get_latest_snapshot() == latest
