# NDIAYE AUTONOMOUS FACTORY

**Packaging Line Simulator** — prototype de supervision industrielle avec données entièrement simulées.

## Objectif
Superviser une ligne de conditionnement : convoyage, remplissage, bouchonnage, étiquetage et emballage.

## Architecture
- `frontend/` : interface opérateur React + TypeScript + Vite.
- `backend/` : API Python + FastAPI.
- `simulator/` : génération de télémétrie simulée.
- `tests/` : tests automatisés (à ajouter).

## Démarrage local
### API (PowerShell)
```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn backend.main:app --reload
```
API : http://127.0.0.1:8000 — documentation : http://127.0.0.1:8000/docs

### Interface (second terminal)
```powershell
cd frontend
npm install
npm run dev
```
Interface : http://localhost:5173

## Sécurité
Prototype de simulation uniquement. Aucune machine réelle n'est connectée ou commandée. Les mesures affichées sont fictives et servent uniquement à tester l'interface.
