from datetime import datetime, timedelta, timezone
from email import message_from_string
import importlib.util
from pathlib import Path
import sys

import pytest

WORKER_DIR = Path(__file__).resolve().parents[1]
if str(WORKER_DIR) not in sys.path:
    sys.path.insert(0, str(WORKER_DIR))

APP_PATH = WORKER_DIR / "app.py"
SPEC = importlib.util.spec_from_file_location("email_worker_app", APP_PATH)
email_worker = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(email_worker)


class FakeCollection:
    def __init__(self, users):
        self.users = users
        self.updates = []
        self.last_query = None

    def find(self, query=None):
        self.last_query = query
        for user in self.users:
            if query and query.get("paused") == {"$ne": True} and user.get("paused") is True:
                continue
            yield user

    def update_one(self, query, update):
        self.updates.append((query, update))


class FakeTransport:
    def __init__(self, failing_recipients=None):
        self.sent = []
        self.failing_recipients = set(failing_recipients or [])
        self.closed = False

    def send(self, sender, recipient, subject, html_content, text_content=None):
        if recipient in self.failing_recipients:
            raise RuntimeError("SMTP rejected recipient")
        self.sent.append((sender, recipient, subject, html_content))

    def close(self):
        self.closed = True


class FakeSMTPServer:
    def __init__(self, failing_recipients=None):
        self.sent = []
        self.failing_recipients = set(failing_recipients or [])
        self.started_tls = False
        self.credentials = None
        self.closed = False

    def starttls(self):
        self.started_tls = True

    def login(self, username, password):
        self.credentials = (username, password)

    def sendmail(self, sender, recipient, message):
        if recipient in self.failing_recipients:
            raise RuntimeError("SMTP rejected recipient")
        self.sent.append((sender, recipient, message))

    def quit(self):
        self.closed = True


def test_format_content_sanitizes_html_and_includes_optional_article():
    html = email_worker.format_content(
        {
            "title": "Two <Sum>",
            "difficulty": "Easy",
            "html_description": "<p>Find two values.</p><script>alert(1)</script>",
            "problem_url": "https://example.test/two-sum",
            "article_url": "https://example.test/article",
        }
    )

    assert "<h3>Two &lt;Sum&gt;</h3>" in html
    assert "Difficulty : Easy" in html
    assert "<p>Find two values.</p>" in html
    assert "<script>" not in html
    assert "https://example.test/two-sum" in html
    assert "https://example.test/article" in html


def test_format_content_omits_missing_article():
    html = email_worker.format_content(
        {
            "title": "Two Sum",
            "difficulty": "Easy",
            "html_description": "<p>Find two values.</p>",
            "problem_url": "https://example.test/two-sum",
        }
    )

    assert "Article Link" not in html


def test_format_content_renders_escaped_constraints_and_complexities():
    html = email_worker.format_content(
        {
            "title": "Shortest Path",
            "difficulty": "Medium",
            "html_description": "<p>Find shortest path.</p>",
            "constraints": "1 <= V <= 10^5\nsrc != dest",
            "expected_time_complexity": "O((V + E) log V)",
            "expected_auxiliary_space": "O(V + E)",
            "problem_url": "https://example.test/shortest-path",
        }
    )

    assert "<strong>Constraints:</strong>" in html
    assert "<code>1 &lt;= V &lt;= 10^5</code>" in html
    assert "<code>src != dest</code>" in html
    assert "<strong>Expected Complexities:</strong>" in html
    assert "O((V + E) log V)" in html
    assert "O(V + E)" in html


def test_sent_today_uses_ist_day_boundaries():
    now_utc = datetime(2026, 12, 17, 1, 0, tzinfo=timezone.utc)
    prev_ist_day = datetime(2026, 12, 16, 18, 0, tzinfo=timezone.utc)
    same_ist_day = datetime(2026, 12, 16, 19, 0, tzinfo=timezone.utc)

    assert email_worker.sent_today(None, now=now_utc) is False
    assert email_worker.sent_today(prev_ist_day, now=now_utc) is False
    assert email_worker.sent_today(same_ist_day, now=now_utc) is True
    assert email_worker.sent_today(same_ist_day.replace(tzinfo=None), now=now_utc) is True


def test_run_email_job_sends_both_platforms_to_active_users_and_skips_paused():
    now = datetime.now(timezone.utc)
    collection = FakeCollection(
        [
            {
                "_id": "active-user",
                "email": "active@example.com",
                "paused": False,
                "lastSent": {"gfg": now - timedelta(days=2)},
            },
            {
                "_id": "partially-sent-user",
                "email": "partial@example.com",
                "paused": False,
                "lastSent": {"leetcode": now},
            },
            {
                "_id": "paused-user",
                "email": "paused@example.com",
                "paused": True,
                "lastSent": {},
            },
        ]
    )
    transport = FakeTransport()

    summary = email_worker.run_email_job(
        collection=collection,
        gfg_html="<p>GFG</p>",
        lc_html="<p>LeetCode</p>",
        transport=transport,
        sender_email="noreply@example.com",
    )

    assert summary == {"sent": 3, "failed": 0}
    assert [(item[1], item[2]) for item in transport.sent] == [
        ("active@example.com", "Your Daily Coding Problem - GeeksforGeeks"),
        ("active@example.com", "Your Daily Coding Problem - LeetCode"),
        ("partial@example.com", "Your Daily Coding Problem - GeeksforGeeks"),
    ]
    assert [update[0]["_id"] for update in collection.updates] == [
        "active-user",
        "active-user",
        "partially-sent-user",
    ]


def test_run_email_job_still_delivers_working_platform_when_one_provider_fails(monkeypatch):
    collection = FakeCollection(
        [{"_id": "active-user", "email": "active@example.com", "paused": False, "lastSent": {}}]
    )
    transport = FakeTransport()

    def fail_gfg():
        raise RuntimeError("GFG unavailable")

    monkeypatch.setattr(email_worker.geeksforgeeks, "get_potd_problem", fail_gfg)

    summary = email_worker.run_email_job(
        collection=collection,
        lc_html="<p>LeetCode</p>",
        transport=transport,
        sender_email="noreply@example.com",
    )

    assert summary == {"sent": 1, "failed": 1}
    assert len(transport.sent) == 1
    assert transport.sent[0][2] == "Your Daily Coding Problem - LeetCode"


def test_smtp_transport_reuses_connection_and_builds_mime_message(monkeypatch):
    smtp_server = FakeSMTPServer()
    connect_calls = []

    def fake_smtp(host, port, timeout=30):
        connect_calls.append((host, port, timeout))
        return smtp_server

    monkeypatch.setattr(email_worker.smtplib, "SMTP", fake_smtp)
    monkeypatch.setenv("EMAIL_TRANSPORT", "smtp")
    monkeypatch.setenv("SMTP_HOST", "smtp.example.test")
    monkeypatch.setenv("SMTP_PORT", "587")
    monkeypatch.setenv("SMTP_USER", "smtp-user")
    monkeypatch.setenv("SMTP_PASSWORD", "smtp-pass")
    monkeypatch.setenv("SENDER_EMAIL", "sender@example.com")

    collection = FakeCollection(
        [{"_id": "user-1", "email": "user1@example.com", "paused": False, "lastSent": {}}]
    )

    summary = email_worker.run_email_job(
        collection=collection,
        gfg_html="<p>GFG</p>",
        lc_html="<p>LeetCode</p>",
    )

    assert summary == {"sent": 2, "failed": 0}
    assert len(connect_calls) == 1
    assert smtp_server.started_tls is True
    assert smtp_server.credentials == ("smtp-user", "smtp-pass")
    assert smtp_server.closed is True
    assert len(smtp_server.sent) == 2

    parsed = message_from_string(smtp_server.sent[0][2])
    assert parsed["From"] == "sender@example.com"
    assert parsed["To"] == "user1@example.com"
    assert parsed["Subject"] == "Your Daily Coding Problem - GeeksforGeeks"
    assert len(collection.updates) == 2


def test_smtp_transport_does_not_update_last_sent_on_failure(monkeypatch):
    smtp_server = FakeSMTPServer(failing_recipients={"fail@example.com"})
    monkeypatch.setattr(email_worker.smtplib, "SMTP", lambda *args, **kwargs: smtp_server)
    monkeypatch.setenv("EMAIL_TRANSPORT", "smtp")
    monkeypatch.setenv("SMTP_HOST", "smtp.example.test")
    monkeypatch.setenv("SENDER_EMAIL", "sender@example.com")

    collection = FakeCollection(
        [
            {"_id": "failing-user", "email": "fail@example.com", "paused": False, "lastSent": {}},
            {"_id": "ok-user", "email": "ok@example.com", "paused": False, "lastSent": {}},
        ]
    )

    summary = email_worker.run_email_job(
        collection=collection,
        gfg_html="<p>GFG</p>",
        lc_html="<p>LeetCode</p>",
    )

    assert summary == {"sent": 2, "failed": 2}
    assert all(update[0]["_id"] == "ok-user" for update in collection.updates)
    assert smtp_server.closed is True


def test_build_email_transport_rejects_unknown_mode():
    with pytest.raises(ValueError, match="Unsupported EMAIL_TRANSPORT"):
        email_worker.build_email_transport(email_transport="ses")


def test_get_user_collection_requires_mongo_uri(monkeypatch):
    monkeypatch.delenv("MONGO_URI", raising=False)
    with pytest.raises(RuntimeError, match="MONGO_URI"):
        email_worker.get_user_collection()
