from datetime import datetime, timezone
from io import BytesIO

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

from simulator.line import get_line_snapshot
from backend.storage import (
    get_history,
    get_latest_snapshot,
    initialize_database,
    save_snapshot,
)

app = FastAPI(
    title="NDIAYE AUTONOMOUS FACTORY API",
    version="0.4.0",
    description="API de supervision d'une ligne de conditionnement simulée.",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup() -> None:
    initialize_database()


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "mode": "simulation",
        "storage": "sqlite",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/api/line")
def line_status():
    snapshot = get_line_snapshot()
    save_snapshot(snapshot)
    return snapshot


@app.get("/api/history")
def production_history():
    points = get_history(limit=120)
    return {
        "points": points,
        "retention": "120 dernières mesures affichées; jusqu'à 10000 conservées dans SQLite",
        "storage": "sqlite",
    }


@app.get("/api/alerts")
def intelligent_alerts():
    latest = get_latest_snapshot() or get_line_snapshot()
    alerts = []
    for station in latest["stations"]:
        if station["state"] == "stopped":
            alerts.append({
                "level": "critical",
                "station": station["name"],
                "title": "Arrêt détecté",
                "message": "Le poste est signalé à l'arrêt par le simulateur.",
            })
        if station["temperature_c"] >= 46:
            alerts.append({
                "level": "warning",
                "station": station["name"],
                "title": "Température élevée",
                "message": f"Température simulée de {station['temperature_c']} °C.",
            })
        if station["speed_pct"] and station["speed_pct"] < 90:
            alerts.append({
                "level": "info",
                "station": station["name"],
                "title": "Vitesse réduite",
                "message": f"Vitesse simulée de {station['speed_pct']} %.",
            })
    return {
        "mode": "simulation",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "alerts": alerts,
        "note": "Règles de détection déterministes, pas un modèle IA entraîné.",
    }


@app.get("/api/report.pdf")
def production_report():
    latest = get_latest_snapshot() or get_line_snapshot()
    history = get_history(limit=120)
    buffer = BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=A4)
    _, height = A4
    y = height - 55
    pdf.setTitle("Rapport de production - NDIAYE AUTONOMOUS FACTORY")
    pdf.setFont("Helvetica-Bold", 18)
    pdf.drawString(48, y, "NDIAYE AUTONOMOUS FACTORY")
    y -= 28
    pdf.setFont("Helvetica", 10)
    pdf.drawString(48, y, "Rapport de supervision - données simulées et historique SQLite")
    y -= 32
    pdf.setFont("Helvetica-Bold", 12)
    pdf.drawString(48, y, latest["line_name"])
    y -= 25
    pdf.setFont("Helvetica", 10)
    rows = [
        f"Date du rapport : {datetime.now().astimezone().strftime('%d/%m/%Y %H:%M:%S')}",
        f"Production : {latest['production']['produced']} / {latest['production']['target']} unités",
        f"Rejets : {latest['production']['rejected']} unités",
        f"TRS / OEE : {latest['oee_pct']} %",
        f"Disponibilité : {latest['availability_pct']} %",
        f"Performance : {latest['performance_pct']} %",
        f"Qualité : {latest['quality_pct']} %",
        f"Mesures conservées dans l'historique : {len(history)}",
        "", "ÉTAT DES POSTES",
    ]
    for row in rows:
        pdf.drawString(48, y, row)
        y -= 19
    for station in latest["stations"]:
        if y < 75:
            pdf.showPage()
            y = height - 55
            pdf.setFont("Helvetica", 10)
        pdf.drawString(
            58, y,
            f"- {station['name']} : {station['state']} | vitesse "
            f"{station['speed_pct']} % | température {station['temperature_c']} C",
        )
        y -= 18
    y -= 10
    pdf.setFont("Helvetica-Oblique", 8)
    pdf.drawString(
        48, y,
        "Prototype de démonstration : ces valeurs ne proviennent pas d'une machine réelle.",
    )
    pdf.save()
    buffer.seek(0)
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=rapport-production-ndiaye.pdf"},
    )
