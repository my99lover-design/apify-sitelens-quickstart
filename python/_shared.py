"""Shared helpers for the Python examples (needs `requests` — see requirements.txt)."""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path
from typing import Any

import requests

ROOT = Path(__file__).resolve().parent.parent


def load_env() -> None:
    """Load KEY=VALUE lines from the repo-root .env (no python-dotenv needed)."""
    env_path = ROOT / ".env"
    if not env_path.exists():
        return
    for raw in env_path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
            value = value[1:-1]
        os.environ.setdefault(key.strip(), value)


def require_env(name: str, hint: str = "") -> str:
    value = os.environ.get(name)
    if not value:
        print(f"Missing {name}. {hint}".strip(), file=sys.stderr)
        sys.exit(1)
    return value


def run_actor(actor_slug: str, actor_input: dict, max_total_charge_usd: float | None = None) -> list[dict]:
    """Run a SebitLab Apify actor synchronously and return its dataset items.

    POST https://api.apify.com/v2/acts/sebitlab~<actor>/run-sync-get-dataset-items
    The request stays open until the run finishes (max 5 minutes).
    """
    token = require_env(
        "APIFY_TOKEN",
        "Get one at https://console.apify.com/settings/integrations and put it in .env",
    )
    cap = max_total_charge_usd
    if cap is None:
        cap = float(os.environ.get("MAX_TOTAL_CHARGE_USD", "0.5"))

    url = f"https://api.apify.com/v2/acts/sebitlab~{actor_slug}/run-sync-get-dataset-items"
    res = requests.post(
        url,
        params={"token": token, "maxTotalChargeUsd": cap},
        json=actor_input,
        timeout=330,
    )
    if not res.ok:
        raise RuntimeError(f"Apify actor {actor_slug} failed: HTTP {res.status_code} — {res.text[:500]}")
    return res.json()


def site_lens(endpoint: str, target: str) -> dict:
    """Call one SiteLens endpoint through the RapidAPI gateway."""
    key = require_env(
        "RAPIDAPI_KEY",
        "Subscribe to SiteLens (Free plan) on RapidAPI and copy your key from the Endpoints tab",
    )
    host = os.environ.get("SITELENS_HOST", "sitelens.p.rapidapi.com")
    res = requests.get(
        f"https://{host}{endpoint}",
        params={"url": target},
        headers={"X-RapidAPI-Key": key, "X-RapidAPI-Host": host},
        timeout=30,
    )
    try:
        data = res.json()
    except ValueError:
        data = {}
    if not res.ok:
        err = data.get("error") or {}
        detail = ": ".join(x for x in (err.get("code"), err.get("message")) if x)
        raise RuntimeError(f"SiteLens {endpoint} failed: HTTP {res.status_code} {detail}".strip())
    return data


def usage(message: str) -> None:
    print(message, file=sys.stderr)
    sys.exit(1)


def pj(data: Any, limit: int = 800) -> str:
    return json.dumps(data, ensure_ascii=False)[:limit]
