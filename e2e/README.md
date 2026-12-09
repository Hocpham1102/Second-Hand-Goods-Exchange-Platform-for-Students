# CampusExchange Black-Box E2E Acceptance Suite

Requires both backend (`http://127.0.0.1:8080`) and frontend (`http://127.0.0.1:3000`) to be running against the seeded PostgreSQL database, plus Python 3 with `playwright` installed.

## Run

```powershell
python e2e/acceptance_e2e.py
```

Optional environment overrides:
- `E2E_BASE_URL` (default: `http://127.0.0.1:3000`)
- `E2E_STUDENT_CODE` / `E2E_STUDENT_PASSWORD` (default: `20210001` / `123456`)
- `E2E_STUDENT2_CODE` / `E2E_STUDENT2_PASSWORD` (default: `20210002` / `123456`)
- `E2E_ADMIN_CODE` / `E2E_ADMIN_PASSWORD` (default: `ADMIN01` / `admin123`)
