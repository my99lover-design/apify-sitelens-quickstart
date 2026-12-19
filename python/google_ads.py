#!/usr/bin/env python3
"""Apify actor: sebitlab/google-ads-transparency-kr-jp
https://apify.com/sebitlab/google-ads-transparency-kr-jp
From $1.40 / 1,000 ads scraped (pay per event).

Usage:
    python3 python/google_ads.py [domain] [maxAds] [--advertisers]
      domain        default: oliveyoung.co.kr   (e.g. nike.com, rakuten.co.jp)
      maxAds        default: 20
      --advertisers look up advertiser IDs/names instead of ads ($0.002 per lookup)
"""
from __future__ import annotations

import json
import sys

from _shared import load_env, run_actor

load_env()

advertisers_mode = "--advertisers" in sys.argv
positional = [a for a in sys.argv[1:] if not a.startswith("--")]
target = positional[0] if positional else "oliveyoung.co.kr"
max_ads = int(positional[1]) if len(positional) > 1 else 20

if advertisers_mode:
    found = run_actor(
        "google-ads-transparency-kr-jp",
        {"mode": "advertisers", "searchQueries": [target]},
        max_total_charge_usd=0.2,
    )
    print(f"{len(found)} advertiser lookup rows for '{target}'")
    for row in found[:10]:
        print(" -", json.dumps(row, ensure_ascii=False)[:300])
else:
    ads = run_actor(
        "google-ads-transparency-kr-jp",
        {
            "mode": "ads",
            "domains": [target],
            "regions": ["KR", "JP"],  # ISO alpha-2; leave [] for "anywhere"
            "format": "ALL",  # ALL | TEXT | IMAGE | VIDEO
            "maxAdsPerTarget": max_ads,
            "includeDetails": True,
            "includeAdCopy": True,
            "downloadMedia": False,  # True = save image creatives to the KV store (+$0.003/file)
            "watch": False,  # True on a schedule = only new ads are returned and charged
        },
        max_total_charge_usd=0.5,
    )

    by_format: dict[str, int] = {}
    for ad in ads:
        key = ad.get("format") or "unknown"
        by_format[key] = by_format.get(key, 0) + 1

    print(f"{len(ads)} ads for {target} (KR/JP)", by_format)
    for ad in ads[:10]:
        copy = ad.get("headline") or ad.get("description") or "(no text)"
        print(
            f" - [{ad.get('format')}] {str(copy)[:90]} | last shown {ad.get('lastShown', '?')}"
            f" | {ad.get('advertiserName', '')}"
        )
