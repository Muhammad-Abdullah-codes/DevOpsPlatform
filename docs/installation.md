# Installation

This guide covers setting up the DevOps Platform locally on **Windows (PowerShell)**.

## Prerequisites

Verify your core tools in PowerShell:

```powershell
node --version
npm --version
git --version
docker --version
docker compose version
python --version
```

Start **Docker Desktop** before running PostgreSQL, Docker image builds, or local Kubernetes (`kind`).

## 1. Environment variables

Copy the relevant sections from `.env.example` into:

- `.env` (repository root, for Docker Compose PostgreSQL)
- `backend/.env` (backend configuration, JWT secret, GitHub App settings)

Never commit `.env` files or private keys (`*.pem`, `*.key`) to Git.

## 2. Database (PostgreSQL)

```powershell
docker compose up -d
docker compose ps
```

## 3. Platform Backend

```powershell
cd backend
npm install
npm run dev
```

Verify the health endpoint:

```powershell
Invoke-RestMethod http://localhost:5000/api/health
```

## 4. Developer Portal (Frontend)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## 5. Documentation Portal (MkDocs)

```powershell
python -m venv docs-venv
.\docs-venv\Scripts\Activate.ps1
pip install mkdocs-material
mkdocs serve
```

Open `http://127.0.0.1:8000`.
