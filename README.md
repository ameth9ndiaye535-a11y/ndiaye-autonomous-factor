# NDIAYE AUTONOMOUS FACTORY

**Packaging Line Simulator** — prototype de supervision industrielle avec données entièrement simulées.

## Objectif
Superviser une ligne de conditionnement : convoyage, remplissage, bouchonnage, étiquetage et emballage.

## Architecture
- `frontend/` : interface opérateur React + TypeScript + Vite.
- `backend/` : API Python + FastAPI et persistance SQLite.
- `backend/data/factory_history.sqlite3` : base créée automatiquement au premier démarrage (non versionnée).
- `simulator/` : génération de télémétrie simulée.

## Démarrage local
### API (PowerShell, depuis la racine du dépôt)
```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn backend.main:app --reload
```
API : http://127.0.0.1:8000 — documentation : http://127.0.0.1:8000/docs

## Tests
```powershell
pip install -r requirements-dev.txt
python -m pytest -q
```

### Interface (second terminal)
```powershell
cd frontend
npm install
npm run dev
```
Interface : http://localhost:5173

## Historique SQLite
Chaque appel à `/api/line` enregistre un instantané dans SQLite.
- `/api/history` affiche les 120 mesures les plus récentes.
- Jusqu'à 10 000 mesures sont conservées localement.
- Les mesures restent disponibles après redémarrage du serveur.
- La base est créée automatiquement dans `backend/data/`.

## Sécurité et limites
Prototype de simulation uniquement. Aucune machine réelle n'est connectée ou commandée. Les alertes sont basées sur des règles simples, pas sur un modèle IA entraîné. La base SQLite est locale à la machine qui exécute l'API; elle n'est pas partagée entre plusieurs serveurs.
