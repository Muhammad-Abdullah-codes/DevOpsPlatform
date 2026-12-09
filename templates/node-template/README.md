# {{PROJECT_NAME}}

{{PROJECT_DESCRIPTION}}

- **Team:** {{TEAM_NAME}}
- **Environment:** {{ENVIRONMENT}}
- **Runtime:** Node.js (Express)

## Endpoints

- `GET /health` — liveness and readiness health check
- `GET /api/info` — application metadata

## Local development

```powershell
npm install
npm test
npm start
```

The server listens on `PORT` (default `3000`).
