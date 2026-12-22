import json
from urllib.parse import urlparse

from bs4 import BeautifulSoup

from .http import build_session, get_request_timeout

GFG_POTD_API = "https://practiceapi.geeksforgeeks.org/api/vr/problems-of-day/problem/today/"
DEFAULT_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "en-US,en;q=0.9",
    "Origin": "https://www.geeksforgeeks.org",
    "Referer": "https://www.geeksforgeeks.org/",
}

http_session = build_session(allowed_methods=("GET",))


def extract_slug_from_url(url):
    if not url:
        return None
    parsed = urlparse(url)
    parts = parsed.path.strip("/").split("/")

    if len(parts) >= 2 and parts[0] == "problems":
        return parts[1]

    return None


def fetch_potd():
    res = http_session.get(
        GFG_POTD_API,
        headers=DEFAULT_HEADERS,
        timeout=get_request_timeout(),
    )
    res.raise_for_status()

    data = res.json()
    return {
        "problem_url": data.get("problem_url"),
    }


def fetch_problem(slug):
    problem_url = f"https://www.geeksforgeeks.org/problems/{slug}/1"

    headers = {
        **DEFAULT_HEADERS,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    }

    res = http_session.get(problem_url, headers=headers, timeout=get_request_timeout())
    res.raise_for_status()

    soup = BeautifulSoup(res.text, "html.parser")
    script = soup.find("script", id="__NEXT_DATA__")

    if not script or not script.string:
        raise ValueError("__NEXT_DATA__ not found")

    next_data = json.loads(script.string)
    page_props = (next_data.get("props") or {}).get("pageProps") or {}
    problem_api = ((page_props.get("initialState") or {}).get("problemApi") or {}).get(
        "queries"
    ) or {}

    if not problem_api:
        raise ValueError("Problem query data missing in __NEXT_DATA__")

    dynamic_key = next(iter(problem_api.keys()))
    problem = (problem_api.get(dynamic_key) or {}).get("data")
    if not problem:
        raise ValueError("Problem payload missing in __NEXT_DATA__")

    articles = problem.get("article_list") or []

    return {
        "title": problem.get("problem_name"),
        "html_description": problem.get("problem_question"),
        "difficulty": problem.get("difficulty"),
        "constraints": problem.get("constraints_display") or problem.get("constraints"),
        "expected_time_complexity": problem.get("expected_time_complexity"),
        "expected_auxiliary_space": problem.get("expected_auxiliary_space"),
        "problem_url": page_props.get("canonicalUrlWithOutQueryParams") or problem_url,
        "article_url": articles[0] if articles else None,
    }


def get_potd_problem():
    potd = fetch_potd()
    slug = extract_slug_from_url(potd.get("problem_url"))
    if not slug:
        raise ValueError("Invalid GeeksforGeeks POTD URL")
    return fetch_problem(slug)
