#!/usr/bin/env python3
"""SiteLens (RapidAPI) — metadata, tech stack and SEO audit for any public URL.

Usage:
    python3 python/sitelens.py [url] [endpoint]
      url       default: https://github.com
      endpoint  /v1/audit (default) | /v1/metadata | /v1/techstack

Free plan: 50 requests/month. Paid: $15/5,000 · $29/25,000 · $49/100,000.
"""
from __future__ import annotations

import json
import sys

from _shared import load_env, site_lens

load_env()

target = sys.argv[1] if len(sys.argv) > 1 else "https://github.com"
endpoint = sys.argv[2] if len(sys.argv) > 2 else "/v1/audit"

data = site_lens(endpoint, target)

if endpoint == "/v1/metadata":
    print(
        json.dumps(
            {
                "url": data.get("url"),
                "httpStatus": data.get("httpStatus"),
                "elapsedMs": data.get("elapsedMs"),
                "title": data.get("title"),
                "description": data.get("description"),
                "canonical": data.get("canonical"),
                "language": data.get("language"),
                "openGraph": data.get("openGraph"),
                "twitterCard": data.get("twitterCard"),
                "jsonLdTypes": (data.get("jsonLd") or {}).get("types"),
                "botProtection": data.get("botProtection"),
            },
            ensure_ascii=False,
            indent=2,
        )
    )
elif endpoint == "/v1/techstack":
    print(f"{data.get('url')} -> HTTP {data.get('httpStatus')} · {data.get('elapsedMs')} ms")
    print("stack  :", ", ".join(data.get("stack") or []) or "(none detected)")
    for category, items in (data.get("categories") or {}).items():
        names = ", ".join(f"{d.get('name')} ({d.get('confidence')})" for d in (items or []))
        print(f"{category:<9}: {names or '-'}")
else:
    print(
        f"{data.get('url')} -> SEO {data.get('score')}/100 ({data.get('grade')})"
        f" · HTTP {data.get('httpStatus')} · {data.get('elapsedMs')} ms"
    )
    summary = data.get("summary") or {}
    print(
        f"checks : {summary.get('passed', '?')} passed, {summary.get('warnings', '?')} warnings,"
        f" {summary.get('failed', '?')} failed (of {summary.get('total', '?')})"
    )
    for check in data.get("checks") or []:
        if check.get("status") != "pass":
            print(f"  [{check.get('status')}] {check.get('id')}: {check.get('message')}")
    stack = (data.get("techStack") or {}).get("stack") or []
    print("stack  :", ", ".join(stack) or "(none detected)")
    print("title  :", (data.get("metadata") or {}).get("title"))
