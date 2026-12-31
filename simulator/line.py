import random
from datetime import datetime, timezone

_STATIONS = [
    ("conveyor", "Convoyeur"), ("filler", "Remplissage"),
    ("capper", "Bouchonnage"), ("labeler", "Étiquetage"),
    ("packer", "Emballage"),
]

def get_line_snapshot():
    produced = random.randint(820, 980)
    target = 1000
    rejected = random.randint(4, 18)
    stations = []
    for order, (station_id, name) in enumerate(_STATIONS, start=1):
        running = random.random() > 0.06
        stations.append({
            "id": station_id, "name": name,
            "state": "running" if running else "stopped",
            "speed_pct": random.randint(86, 100) if running else 0,
            "temperature_c": round(random.uniform(27, 49), 1),
            "order": order,
        })
    return {
        "mode": "SIMULATION",
        "line_name": "Ligne de conditionnement 01",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "production": {"produced": produced, "target": target, "rejected": rejected,
                       "progress_pct": round(produced / target * 100, 1)},
        "oee_pct": round(random.uniform(78, 94), 1),
        "availability_pct": round(random.uniform(90, 99), 1),
        "performance_pct": round(random.uniform(82, 98), 1),
        "quality_pct": round((produced - rejected) / produced * 100, 2),
        "stations": stations,
        "alerts": [{"id": "SIM-001", "level": "info",
                    "title": "Données de démonstration",
                    "message": "Mesures générées par le simulateur logiciel."}],
    }
