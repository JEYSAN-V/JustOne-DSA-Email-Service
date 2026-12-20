import os

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry


def build_session(allowed_methods=("GET",)):
    session = requests.Session()
    retry = Retry(
        total=3,
        backoff_factor=0.5,
        status_forcelist=[429, 500, 502, 503, 504],
        allowed_methods=list(allowed_methods),
    )
    adapter = HTTPAdapter(max_retries=retry)
    session.mount("https://", adapter)
    session.mount("http://", adapter)
    return session


def get_request_timeout(default="15"):
    return float(os.getenv("REQUEST_TIMEOUT_SECONDS", default))
