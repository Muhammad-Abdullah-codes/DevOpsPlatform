# Troubleshooting

Common issues and how to resolve them on Windows (PowerShell).

## Docker commands fail to connect to the daemon

**Symptom:** `open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified`.

**Fix:** Start **Docker Desktop** and wait until the engine status shows running before running `docker compose up -d`, `docker build`, or `kind`.

## Frontend cannot reach the backend (CORS or network error)

**Symptom:** The Dashboard shows `API unavailable` or browser console reports a CORS error.

**Fix:**
1. Verify the backend is running on port `5000`: `Invoke-RestMethod http://localhost:5000/api/health`.
2. Verify `FRONTEND_URL=http://localhost:5173` in `backend/.env`.
3. Verify the frontend is running on port `5173`.

## Database connection error on `/api/health`

**Symptom:** Backend reports database unavailable.

**Fix:** Check `docker compose ps`, start PostgreSQL with `docker compose up -d`, and verify `DATABASE_URL` in `backend/.env` matches `.env`.

## Pod stays in `CrashLoopBackOff` or `ImagePullBackOff`

**Fix:**
1. Inspect pod events: `kubectl describe pod <pod-name> -n <namespace>`.
2. Check logs: `kubectl logs <pod-name> -n <namespace>`.
3. Verify the image tag in `devops-deployments` is a valid commit SHA (never `latest`) and that the container port matches `/health` (`3000` for Node.js, `8001` for Python).

## Trivy blocks a release build

**Fix:** Review the Trivy scan artifact in the failed GitHub Actions run, upgrade the affected base image or package dependency in a Pull Request, and merge to `main` once clean.
