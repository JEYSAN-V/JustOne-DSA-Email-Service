from urllib.parse import urlparse

from .http import build_session, get_request_timeout

LEETCODE_URL = "https://leetcode.com/graphql"
BASE_URL = "https://leetcode.com"
DEFAULT_HEADERS = {
    "User-Agent": "JustOneProblemService/1.0",
    "Accept": "application/json",
    "Referer": "https://leetcode.com/",
}

http_session = build_session(allowed_methods=("GET", "POST"))


def extract_slug_from_url(url):
    if not url:
        return None
    parsed = urlparse(url)
    parts = parsed.path.strip("/").split("/")

    if len(parts) >= 2 and parts[0] == "problems":
        return parts[1]

    return None


def fetch_potd():
    query = """
    query todayChallenge {
        activeDailyCodingChallengeQuestion {
            date
            link
        }
    }
    """

    res = http_session.post(
        LEETCODE_URL,
        json={"query": query},
        headers=DEFAULT_HEADERS,
        timeout=get_request_timeout(),
    )
    res.raise_for_status()

    payload = res.json()
    data = (payload.get("data") or {}).get("activeDailyCodingChallengeQuestion")
    if not data or not data.get("link"):
        raise ValueError("Missing activeDailyCodingChallengeQuestion in LeetCode response")

    problem_url = BASE_URL + data["link"]
    slug = extract_slug_from_url(problem_url)
    if not slug:
        raise ValueError("Unable to extract slug from LeetCode POTD link")

    return {
        "date": data.get("date"),
        "slug": slug,
        "problem_url": problem_url,
    }


def fetch_problem(slug):
    query = """
    query questionData($titleSlug: String!) {
        question(titleSlug: $titleSlug) {
            content
            difficulty
        }
    }
    """

    res = http_session.post(
        LEETCODE_URL,
        json={"query": query, "variables": {"titleSlug": slug}},
        headers=DEFAULT_HEADERS,
        timeout=get_request_timeout(),
    )
    res.raise_for_status()

    question = (res.json().get("data") or {}).get("question")
    if not question:
        return None

    return {
        "title": slug.replace("-", " ").title(),
        "difficulty": question.get("difficulty"),
        "html_description": question.get("content"),
        "problem_url": f"{BASE_URL}/problems/{slug}/",
    }


def get_potd_problem():
    potd = fetch_potd()
    problem = fetch_problem(potd["slug"])
    if not problem:
        raise ValueError(f"LeetCode problem not found for slug: {potd['slug']}")
    return problem
