import importlib.util
import os
from pathlib import Path
import sys

from dotenv import load_dotenv
import pytest

WORKER_DIR = Path(__file__).resolve().parents[1]
if str(WORKER_DIR) not in sys.path:
    sys.path.insert(0, str(WORKER_DIR))

load_dotenv(WORKER_DIR / ".env")

APP_PATH = WORKER_DIR / "app.py"
SPEC = importlib.util.spec_from_file_location("email_worker_app", APP_PATH)
email_worker = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(email_worker)

LIVE_ENABLED = os.getenv("RUN_LIVE_EMAIL_TEST") == "1" and bool(os.getenv("LIVE_EMAIL_TO"))


class SingleRecipientCollection:
    """In-memory collection so live verification does not mutate MongoDB."""

    def __init__(self, recipient):
        self.user = {
            "_id": "live-verification-user",
            "email": recipient,
            "paused": False,
            "lastSent": {},
        }
        self.updates = []

    def find(self, query=None):
        yield self.user

    def update_one(self, query, update):
        self.updates.append((query, update))


@pytest.mark.live
@pytest.mark.skipif(
    not LIVE_ENABLED,
    reason="Set RUN_LIVE_EMAIL_TEST=1 and LIVE_EMAIL_TO=<email> to send live POTD emails",
)
def test_send_live_todays_problems():
    recipient = os.environ["LIVE_EMAIL_TO"].strip()
    collection = SingleRecipientCollection(recipient)

    summary = email_worker.run_email_job(collection=collection)

    assert summary == {"sent": 2, "failed": 0}
    assert len(collection.updates) == 2
