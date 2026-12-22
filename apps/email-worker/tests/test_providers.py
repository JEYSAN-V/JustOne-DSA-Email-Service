import json
from pathlib import Path
import sys
from types import SimpleNamespace

WORKER_DIR = Path(__file__).resolve().parents[1]
if str(WORKER_DIR) not in sys.path:
    sys.path.insert(0, str(WORKER_DIR))

from providers import geeksforgeeks, leetcode


def fake_response(payload=None, text=""):
    return SimpleNamespace(
        raise_for_status=lambda: None,
        json=lambda: payload,
        text=text,
    )


def gfg_problem_html():
    payload = {
        "props": {
            "pageProps": {
                "initialState": {
                    "problemApi": {
                        "queries": {
                            "problem-query": {
                                "data": {
                                    "problem_name": "Two Sum",
                                    "problem_question": "<p>Problem description</p>",
                                    "difficulty": "Easy",
                                    "constraints_display": "1 <= n <= 10^5\n1 <= arr[i] <= 10^9",
                                    "expected_time_complexity": "O(n)",
                                    "expected_auxiliary_space": "O(n)",
                                    "article_list": ["https://example.test/article"],
                                }
                            }
                        }
                    }
                },
                "canonicalUrlWithOutQueryParams": (
                    "https://www.geeksforgeeks.org/problems/two-sum/1"
                ),
            }
        }
    }
    return (
        '<script id="__NEXT_DATA__" type="application/json">'
        + json.dumps(payload)
        + "</script>"
    )


def test_leetcode_get_potd_problem_fetches_and_parses(monkeypatch):
    calls = []

    def fake_post(url, json, **kwargs):
        calls.append((url, json, kwargs))
        if "activeDailyCodingChallengeQuestion" in json["query"]:
            return fake_response(
                {
                    "data": {
                        "activeDailyCodingChallengeQuestion": {
                            "date": "2026-12-17",
                            "link": "/problems/two-sum/",
                        }
                    }
                }
            )
        return fake_response(
            {
                "data": {
                    "question": {
                        "content": "<p>Problem description</p>",
                        "difficulty": "Easy",
                    }
                }
            }
        )

    monkeypatch.setattr(leetcode.http_session, "post", fake_post)
    problem = leetcode.get_potd_problem()

    assert problem == {
        "title": "Two Sum",
        "difficulty": "Easy",
        "html_description": "<p>Problem description</p>",
        "problem_url": "https://leetcode.com/problems/two-sum/",
    }
    assert len(calls) == 2
    assert all("timeout" in call[2] for call in calls)


def test_geeksforgeeks_get_potd_problem_fetches_and_parses(monkeypatch):
    responses = iter(
        [
            fake_response(
                payload={"problem_url": "https://www.geeksforgeeks.org/problems/two-sum/1"}
            ),
            fake_response(text=gfg_problem_html()),
        ]
    )
    calls = []

    def fake_get(*args, **kwargs):
        calls.append((args, kwargs))
        return next(responses)

    monkeypatch.setattr(geeksforgeeks.http_session, "get", fake_get)

    problem = geeksforgeeks.get_potd_problem()

    assert len(calls) == 2
    assert all(call[1].get("headers", {}).get("User-Agent") for call in calls)
    assert calls[0][1]["headers"].get("Referer") == "https://www.geeksforgeeks.org/"

    assert problem == {
        "title": "Two Sum",
        "html_description": "<p>Problem description</p>",
        "difficulty": "Easy",
        "constraints": "1 <= n <= 10^5\n1 <= arr[i] <= 10^9",
        "expected_time_complexity": "O(n)",
        "expected_auxiliary_space": "O(n)",
        "problem_url": "https://www.geeksforgeeks.org/problems/two-sum/1",
        "article_url": "https://example.test/article",
    }


def test_extract_slug_helpers():
    assert (
        leetcode.extract_slug_from_url("https://leetcode.com/problems/two-sum/")
        == "two-sum"
    )
    assert leetcode.extract_slug_from_url("https://example.com/two-sum") is None
    assert (
        geeksforgeeks.extract_slug_from_url(
            "https://www.geeksforgeeks.org/problems/two-sum/1"
        )
        == "two-sum"
    )
    assert geeksforgeeks.extract_slug_from_url("https://example.com/two-sum") is None
