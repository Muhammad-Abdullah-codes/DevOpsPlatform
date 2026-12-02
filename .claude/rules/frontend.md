---
paths:
  - "frontend/**"
---

# Frontend rules (React + TypeScript + Vite)

- Folder layout inside `frontend/src/`: `components/`, `pages/`, `layouts/`, `services/`, `context/` (guide Step 3.2). Pages are one file per screen in `pages/` (see `docs/ARCHITECTURE.md` §6 for the page list).
- All HTTP calls go through the Axios instance in `src/services/api.ts` (base URL `http://localhost:5000/api` in local development). Do not call `fetch`/`axios` directly from components.
- Libraries are fixed by the guide: React Router (navigation), Axios (HTTP), Lucide (icons). Do not add UI kits, state libraries or other dependencies without approval.
- Role-based UI (hiding Admin-only links/buttons) is a convenience only. The backend enforces every permission; never assume the UI check is the protection.
- Never store secrets in frontend code or `VITE_*` variables. JWT storage approach is decided in T-4.6 (see `docs/TASKS.md`).
- Dev server runs on port 5173.
- Tests: Vitest + React Testing Library for components where behaviour matters (navigation, forms, role-based rendering).
