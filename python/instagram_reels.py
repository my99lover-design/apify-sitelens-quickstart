#!/usr/bin/env python3
"""Apify actor: sebitlab/instagram-reel-transcript-hook-extractor
https://apify.com/sebitlab/instagram-reel-transcript-hook-extractor
From $10.00 / 1,000 reels transcribed (pay per event; failed reels are free).

Usage:
    python3 python/instagram_reels.py <reel-url> [reel-url...] [--translate ko|ja]

Accepts instagram.com/reel/<code>/ , /reels/<code>/ , /p/<code>/ or a bare shortcode.
"""
from __future__ import annotations

import sys

from _shared import load_env, run_actor, usage

load_env()

argv = sys.argv[1:]
translate_to = "none"
if "--translate" in argv:
    idx = argv.index("--translate")
    translate_to = argv[idx + 1] if idx + 1 < len(argv) else "none"
    del argv[idx : idx + 2]

urls = [a for a in argv if not a.startswith("--")]
if not urls:
    usage("Usage: python3 python/instagram_reels.py <reel-url> [reel-url...] [--translate ko|ja]")

items = run_actor(
    "instagram-reel-transcript-hook-extractor",
    {
        "reelUrls": urls,
        "maxReels": min(len(urls), 50),
        "hookSeconds": 3,  # the opening seconds that decide retention
        "translateTo": translate_to if translate_to in ("ko", "ja") else "none",
        "includeOnScreenText": False,  # True = OCR over frames (extra event when text is found)
        "saveSrtFiles": True,
        "language": "auto",  # 'ko' / 'ja' improves accuracy for KR/JP reels
        "maxVideoMegabytes": 80,
    },
    max_total_charge_usd=0.5,
)

for item in items:
    if item.get("status") != "SUCCEEDED":
        print(f"x {item.get('url', '(input)')} — {item.get('errorCode', 'FAILED')}: {item.get('errorMessage', '')}")
        continue
    print(f"\nOK {item.get('ownerUsername', '')} {item.get('url', '')}".rstrip())
    print("  hook      :", item.get("hook"))
    print(
        "  language  :",
        item.get("language"),
        "| likes:",
        item.get("likeCount", 0),
        "| comments:",
        item.get("commentCount", 0),
    )
    transcript = " ".join(str(item.get("transcript") or "").split())
    print("  transcript:", transcript[:300])
    if item.get("srtKey"):
        print("  srt key   :", item["srtKey"], "(in the run key-value store)")
    if item.get("translation"):
        print(f"  {item['translation'].get('language')}      :", str(item["translation"].get("text") or "")[:200])
