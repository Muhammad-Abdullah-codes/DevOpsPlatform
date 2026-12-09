# python-template

Python FastAPI REST API application template for the DevOps Platform.

## Endpoints

- `GET /health` — liveness and readiness health check
- `GET /api/info` — application metadata

## Local development

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
pytest
uvicorn app.main:app --host 0.0.0.0 --port 8001
```
