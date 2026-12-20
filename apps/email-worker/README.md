## Daily Email Worker

Sends the daily LeetCode and GeeksforGeeks "Problem of the Day" emails at **6:30 AM IST (`01:00 UTC`)** to all active (non-paused) users using:
- **SMTP** (`EMAIL_TRANSPORT=smtp`, used by `.github/workflows/daily-email.yml` with Gmail SMTP)
- **MongoDB** for user pause state (`paused`) and per-platform `lastSent` tracking (evaluated in IST)
- **Bundled `providers/` modules** (`providers/leetcode.py`, `providers/geeksforgeeks.py`)

## Environment variables

Copy `.env.example` to `.env` for local runs:
- `MONGO_URI`: MongoDB connection string
- `EMAIL_TRANSPORT`: `smtp` (default)
- `SENDER_EMAIL`: Sender email address
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_USE_TLS`, `SMTP_USE_SSL`: Used when `EMAIL_TRANSPORT=smtp`
- `REQUEST_TIMEOUT_SECONDS`: HTTP timeout for upstream problem fetches (default `15`)

## Running locally

```powershell
python apps\email-worker\app.py
```

In production, `.github/workflows/daily-email.yml` runs this script when triggered by `cron-job.org` via GitHub `repository_dispatch` (`trigger-email`) at **6:30 AM IST** daily, or manually via `workflow_dispatch`.

## Live email verification test

To fetch today's live GeeksforGeeks and LeetCode Problems of the Day and send both emails to a single target address (without touching MongoDB):

```powershell
$env:RUN_LIVE_EMAIL_TEST="1"
$env:LIVE_EMAIL_TO="your-email@example.com"
python -m pytest apps\email-worker\tests\test_live_email.py -v
```

Without `RUN_LIVE_EMAIL_TEST=1` and `LIVE_EMAIL_TO`, this test is skipped automatically during normal test runs.
