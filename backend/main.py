from datetime import datetime, timezone
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from simulator.line import get_line_snapshot

app = FastAPI(title="NDIAYE AUTONOMOUS FACTORY API", version="0.1.0",
              description="API de supervision d'une ligne de conditionnement simulée.")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"],
                   allow_credentials=False, allow_methods=["GET"], allow_headers=["*"])

@app.get("/api/health")
def health():
    return {"status": "ok", "mode": "simulation",
            "timestamp": datetime.now(timezone.utc).isoformat()}

@app.get("/api/line")
def line_status():
    return get_line_snapshot()
