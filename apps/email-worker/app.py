from datetime import datetime, timedelta, timezone
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
import html
import logging
import os
import smtplib
import sys
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

import bleach
from dotenv import load_dotenv
import pymongo

from providers import geeksforgeeks, leetcode

load_dotenv()

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
logger = logging.getLogger(__name__)

try:
    IST = ZoneInfo("Asia/Kolkata")
except ZoneInfoNotFoundError:
    IST = timezone(timedelta(hours=5, minutes=30))

ALLOWED_HTML_TAGS = [
    "a",
    "b",
    "blockquote",
    "br",
    "code",
    "div",
    "em",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "i",
    "img",
    "li",
    "ol",
    "p",
    "pre",
    "span",
    "strong",
    "sub",
    "sup",
    "table",
    "tbody",
    "td",
    "th",
    "thead",
    "tr",
    "u",
    "ul",
]

ALLOWED_HTML_ATTRIBUTES = {
    "a": ["href", "title"],
    "img": ["src", "alt"],
}

REQUIRED_PROBLEM_FIELDS = ("title", "difficulty", "html_description", "problem_url")
DEFAULT_DB_NAME = "just-one-user-db"


# -------------------- EMAIL HELPERS --------------------

def sanitize_html(raw_html):
    return bleach.clean(
        raw_html or "",
        tags=ALLOWED_HTML_TAGS,
        attributes=ALLOWED_HTML_ATTRIBUTES,
        protocols=["http", "https"],
        strip=True,
    )


def format_constraints_html(constraints):
    if not constraints:
        return ""
    text = str(constraints).strip()
    if not text:
        return ""
    if any(tag in text.lower() for tag in ("<p", "<li", "<ul", "<ol", "<br", "<div")):
        body = sanitize_html(text)
    else:
        lines = [html.escape(line.strip()) for line in text.splitlines() if line.strip()]
        body = "<ul>" + "".join(f"<li><code>{line}</code></li>" for line in lines) + "</ul>"
    return f"<p><strong>Constraints:</strong></p>{body}"


def format_content(json_data):
    for field in REQUIRED_PROBLEM_FIELDS:
        if not json_data.get(field):
            raise ValueError(f"Missing required problem field: {field}")

    title = html.escape(str(json_data["title"]))
    difficulty = html.escape(str(json_data["difficulty"]))
    problem_url = html.escape(str(json_data["problem_url"]), quote=True)
    safe_description = sanitize_html(json_data["html_description"])

    html_content = f"<h3>{title}</h3>"
    html_content += f"<p>Difficulty : {difficulty}</p>"
    html_content += safe_description
    html_content += format_constraints_html(json_data.get("constraints"))

    time_complexity = json_data.get("expected_time_complexity")
    space_complexity = json_data.get("expected_auxiliary_space")
    if time_complexity or space_complexity:
        html_content += "<p><strong>Expected Complexities:</strong></p><ul>"
        if time_complexity:
            html_content += f"<li>Time Complexity: <code>{html.escape(str(time_complexity))}</code></li>"
        if space_complexity:
            html_content += f"<li>Auxiliary Space: <code>{html.escape(str(space_complexity))}</code></li>"
        html_content += "</ul>"

    html_content += (
        f"<p>Problem Link: "
        f"<a href='{problem_url}'>{problem_url}</a></p>"
    )

    if json_data.get("article_url"):
        article_url = html.escape(str(json_data["article_url"]), quote=True)
        html_content += (
            f"<p>Article Link: "
            f"<a href='{article_url}'>{article_url}</a></p>"
        )
    return html_content


def build_mime_message(sender_email, receiver_email, subject, html_content, text_content=None):
    fallback_text = text_content or f"{subject}\n\nPlease view this email in an HTML-capable client."
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = sender_email
    msg["To"] = receiver_email
    msg.attach(MIMEText(fallback_text, "plain", "utf-8"))
    msg.attach(MIMEText(html_content, "html", "utf-8"))
    return msg


class SmtpTransport:
    """Send emails over a reused SMTP connection."""

    def __init__(
        self,
        host,
        port=587,
        username=None,
        password=None,
        use_tls=True,
        use_ssl=False,
        timeout=30,
    ):
        if not host:
            raise RuntimeError("SMTP_HOST is not defined in environment variables")
        self.host = host
        self.port = int(port)
        self.username = username
        self.password = password
        self.use_tls = use_tls
        self.use_ssl = use_ssl
        self.timeout = float(timeout)
        self._server = None

    def _connect(self):
        if self.use_ssl:
            server = smtplib.SMTP_SSL(self.host, self.port, timeout=self.timeout)
        else:
            server = smtplib.SMTP(self.host, self.port, timeout=self.timeout)
            if self.use_tls:
                server.starttls()
        if self.username and self.password:
            server.login(self.username, self.password)
        return server

    def send(self, sender_email, receiver_email, subject, html_content, text_content=None):
        if self._server is None:
            self._server = self._connect()
        msg = build_mime_message(
            sender_email,
            receiver_email,
            subject,
            html_content,
            text_content=text_content,
        )
        try:
            self._server.sendmail(sender_email, receiver_email, msg.as_string())
        except Exception:
            self.close()
            raise

    def close(self):
        if self._server is not None:
            try:
                self._server.quit()
            except Exception:
                logger.debug("Ignoring error while closing SMTP connection", exc_info=True)
            finally:
                self._server = None


def _parse_bool(value, default=False):
    if value is None:
        return default
    return str(value).strip().lower() in ("1", "true", "yes", "on")


def build_email_transport(email_transport=None):
    mode = (email_transport or os.getenv("EMAIL_TRANSPORT", "smtp")).strip().lower()
    if mode != "smtp":
        raise ValueError(f"Unsupported EMAIL_TRANSPORT: {mode}")

    port = int(os.getenv("SMTP_PORT", "587"))
    use_ssl = _parse_bool(os.getenv("SMTP_USE_SSL"), default=(port == 465))
    use_tls = _parse_bool(os.getenv("SMTP_USE_TLS"), default=(not use_ssl))
    return SmtpTransport(
        host=os.getenv("SMTP_HOST"),
        port=port,
        username=os.getenv("SMTP_USER"),
        password=os.getenv("SMTP_PASSWORD"),
        use_tls=use_tls,
        use_ssl=use_ssl,
        timeout=os.getenv("REQUEST_TIMEOUT_SECONDS", "30"),
    )


# -------------------- UTILS --------------------

def sent_today(last_sent_date, now=None):
    if not last_sent_date:
        return False

    if last_sent_date.tzinfo is None:
        last_sent_date = last_sent_date.replace(tzinfo=timezone.utc)

    reference = now or datetime.now(timezone.utc)
    if reference.tzinfo is None:
        reference = reference.replace(tzinfo=timezone.utc)

    return last_sent_date.astimezone(IST).date() == reference.astimezone(IST).date()


# -------------------- ENV & DB --------------------

def get_user_collection(mongo_uri=None):
    uri = mongo_uri or os.getenv("MONGO_URI")
    if not uri:
        raise RuntimeError("MONGO_URI is not defined in environment variables")
    client = pymongo.MongoClient(uri, serverSelectionTimeoutMS=5000)
    db = client.get_default_database(default=DEFAULT_DB_NAME)
    return client, db["users"]


def fetch_platform_html(platform_name, fetcher):
    try:
        return format_content(fetcher()), False
    except Exception:
        logger.exception("Failed fetching %s POTD", platform_name)
        return None, True


# -------------------- MAIN JOB --------------------

def resolve_sender_email(sender_email=None):
    resolved = sender_email or os.getenv("SENDER_EMAIL") or os.getenv("SMTP_USER")
    if not resolved:
        raise RuntimeError("Sender email is not defined (set SENDER_EMAIL or SMTP_USER)")
    return resolved


def run_email_job(
    collection=None,
    gfg_html=None,
    lc_html=None,
    sender_email=None,
    transport=None,
):
    mongo_client = None
    active_transport = None
    owns_transport = transport is None
    try:
        resolved_sender = resolve_sender_email(sender_email)
        active_transport = transport or build_email_transport()

        fetch_failures = 0

        if gfg_html is None:
            gfg_html, failed = fetch_platform_html("GeeksforGeeks", geeksforgeeks.get_potd_problem)
            if failed:
                fetch_failures += 1

        if lc_html is None:
            lc_html, failed = fetch_platform_html("LeetCode", leetcode.get_potd_problem)
            if failed:
                fetch_failures += 1

        if gfg_html is None and lc_html is None:
            raise RuntimeError("Failed to fetch daily problems for all platforms")

        if collection is None:
            mongo_client, collection = get_user_collection()

        users = collection.find({"paused": {"$ne": True}})

        sent_count = 0
        failed_count = fetch_failures

        deliveries = []
        if gfg_html is not None:
            deliveries.append(("gfg", "Your Daily Coding Problem - GeeksforGeeks", gfg_html))
        if lc_html is not None:
            deliveries.append(("leetcode", "Your Daily Coding Problem - LeetCode", lc_html))

        for user in users:
            email = user.get("email")
            if not email:
                continue

            last_sent = user.get("lastSent") or {}

            for platform, subject, body_html in deliveries:
                if sent_today(last_sent.get(platform)):
                    continue
                try:
                    active_transport.send(
                        resolved_sender,
                        email,
                        subject,
                        body_html,
                    )
                    collection.update_one(
                        {"_id": user["_id"]},
                        {"$set": {f"lastSent.{platform}": datetime.now(timezone.utc)}},
                    )
                    sent_count += 1
                    logger.info("Sent %s email to %s", platform, email)
                except Exception:
                    failed_count += 1
                    logger.exception("Failed sending %s email to %s", platform, email)

        logger.info("Email job finished: sent=%d failed=%d", sent_count, failed_count)
        return {"sent": sent_count, "failed": failed_count}
    finally:
        if owns_transport and active_transport is not None:
            active_transport.close()
        if mongo_client is not None:
            mongo_client.close()


if __name__ == "__main__":
    summary = run_email_job()
    if summary["failed"] > 0:
        sys.exit(1)
