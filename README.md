# DSA Email Service

A monorepo containing the **JustOne** web application (**Vercel**), its Express API (**Render**), and the daily email worker sending both **LeetCode** and **GeeksforGeeks** Problems of the Day at **6:30 AM IST** via **GitHub Actions (`repository_dispatch`)** triggered by **cron-job.org** using Gmail SMTP.

## Repository layout

```text
apps/
  web/                             React/Vite frontend (deployed to Vercel)
  api/                             Express API (deployed to Render)
  email-worker/                    Daily email job (SMTP + bundled providers/)
.github/workflows/
  ci.yml                           Lint, build, and unit tests
  daily-email.yml                  Email job triggered by cron-job.org (repository_dispatch)
render.yaml                        Render Blueprint for apps/api
```

Each app keeps its own `.env.example` template and runtime dependencies. Copy each `.env.example` to `.env` for local runs.

## Local development

From the repository root:

```powershell
npm install
npm run dev:web
```

In another terminal, run the API:

```powershell
npm run dev:api
```

Build and lint the frontend with `npm run build:web` and `npm run lint:web`.

## Python worker setup

Install the worker and test dependencies:

```powershell
python -m pip install -r requirements-test.txt -r apps\email-worker\requirements.txt
```

Run the worker once locally:

```powershell
python apps\email-worker\app.py
```

## Tests

Run all offline JavaScript and Python test suites from the repository root:

```powershell
npm test
npm run test:python
```

| Component | Test command | Coverage |
| --- | --- | --- |
| Web | `npm run test:web` | Auth forms, dashboard profile/pause API integration, logout |
| API | `npm run test:api` | Signup/login/Google auth, JWT middleware, user profile/pause, `/health` |
| Python worker (offline) | `npm run test:python` | SMTP transport, bundled LeetCode & GFG providers, constraints/HTML sanitization, IST idempotency |

### Live POTD email verification test (opt-in)

`apps/email-worker/tests/test_live_email.py` is skipped by default during `npm run test:python` so normal test runs and CI never send real emails. To fetch today's live LeetCode and GeeksforGeeks problems and send both to a specific email address (without touching MongoDB):

```powershell
$env:RUN_LIVE_EMAIL_TEST="1"
$env:LIVE_EMAIL_TO="your-email@example.com"
python -m pytest apps\email-worker\tests\test_live_email.py -v
```

*(Ensure your `apps/email-worker/.env` or environment has `EMAIL_TRANSPORT=smtp` + `SMTP_*` configured.)*

## Production deployment (Vercel + Render + `cron-job.org`)

1. **Backend (`apps/api` on Render)**:
   - Connect your GitHub repo on Render (or use `render.yaml`).
   - Set `MONGO_URI`, `JWT_SECRET`, and `CORS_ORIGINS` (your Vercel URL; leave `GOOGLE_CLIENT_ID` empty if unused).
   - Verify `https://<render-url>/health` returns `{"status":"ok","db":"connected"}`.
2. **Frontend (`apps/web` on Vercel)**:
   - Import the repo with **Root Directory**: `apps/web` (Framework: **Vite**). `apps/web/vercel.json` handles SPA rewrites automatically.
   - Set `VITE_API_URL` to your Render URL (no trailing slash).
   - Update `CORS_ORIGINS` on Render to match your exact Vercel URL.
3. **Daily email worker (`cron-job.org` → GitHub Actions)**:
   - In GitHub **Settings → Secrets and variables → Actions**, add:
     - `MONGO_URI`
     - `SMTP_USER` (your Gmail address)
     - `SMTP_PASSWORD` (your Gmail App Password)
     - `SENDER_EMAIL` (your Gmail address)
     - *(Optional)* `SMTP_HOST` (default `smtp.gmail.com`), `SMTP_PORT` (default `587`)
   - Test once via **Actions → Daily Coding Email Service → Run workflow**.
   - Create a fine-grained GitHub PAT scoped to this repo with **Contents: Read and write**.
   - On [cron-job.org](https://cron-job.org), create a daily **06:30 (`Asia/Kolkata`)** `POST` request to `https://api.github.com/repos/<OWNER>/<REPO>/dispatches` with headers `Accept: application/vnd.github+json`, `Authorization: Bearer <PAT>`, `X-GitHub-Api-Version: 2022-11-28`, `Content-Type: application/json`, and JSON body `{"event_type":"trigger-email"}`.
