from fastapi.testclient import TestClient
import pytest

from backend import main, storage


def _snapshot():
    return {
        "timestamp": "2026-01-01T10:00:00+00:00",
        "line_name": "Ligne de test",
        "production": {"produced": 900, "target": 1000, "rejected": 5},
        "oee_pct": 88.0,
        "availability_pct": 95.0,
        "performance_pct": 92.0,
        "quality_pct": 99.4,
        "stations": [{
            "name": "Poste de test",
            "state": "stopped",
            "speed_pct": 80,
            "temperature_c": 47.0,
        }],
    }


@pytest.fixture
def client(monkeypatch, tmp_path):
    monkeypatch.setattr(storage, "DB_PATH", tmp_path / "history.sqlite3")
    monkeypatch.setattr(main, "get_line_snapshot", _snapshot)
    with TestClient(main.app) as test_client:
        yield test_client


def test_health_endpoint(client):
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["storage"] == "sqlite"


def test_line_endpoint_saves_simulated_snapshot(client):
    response = client.get("/api/line")

    assert response.status_code == 200
    assert response.json() == _snapshot()
    assert storage.get_latest_snapshot() == _snapshot()


def test_history_endpoint_returns_saved_snapshots(client):
    expected = _snapshot()
    storage.save_snapshot(expected)

    response = client.get("/api/history")

    assert response.status_code == 200
    assert response.json()["points"] == [expected]
    assert response.json()["storage"] == "sqlite"


def test_alerts_endpoint_reports_station_conditions(client):
    storage.save_snapshot(_snapshot())

    response = client.get("/api/alerts")

    assert response.status_code == 200
    assert {alert["level"] for alert in response.json()["alerts"]} == {
        "critical",
        "warning",
        "info",
    }


def test_report_endpoint_returns_pdf(client):
    storage.save_snapshot(_snapshot())

    response = client.get("/api/report.pdf")

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert response.content.startswith(b"%PDF-")
