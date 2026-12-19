#!/usr/bin/env python3
"""quickstart.py — run all five products in one go.

  1. SiteLens (RapidAPI)                       — SEO audit + tech stack
  2. Apify google-ads-transparency-kr-jp       — KR/JP ad creatives
  3. Apify instagram-reel-transcript-hook-extractor
  4. Apify threads-scraper
  5. Apify audio-video-transcript-api

Fill in CONFIG below, then:  python3 python/quickstart.py
Every Apify call is capped with maxTotalChargeUsd so a run can never run away.
"""
from __future__ import annotations

import re

from _shared import load_env, run_actor, site_lens

load_env()

# ---------------------------------------------------------------------------
# CONFIG — replace with the competitor / URLs you want to check
# ---------------------------------------------------------------------------
CONFIG = {
    "site": "https://github.com",  # any public URL (SiteLens, free tier: 50/month)
    "ad_domain": "oliveyoung.co.kr",  # Google Ads Transparency domain (KR/JP ads)
    "reels": [],  # e.g. ["https://www.instagram.com/reel/<SHORTCODE>/"]  (leave [] to skip)
    "threads_query": "oliveyoung",  # keyword or #hashtag for Threads search
    "media_url": "",  # direct mp3/mp4 URL or podcast RSS feed (leave "" to skip)
    "summary": True,  # add an AI summary + chapters for the transcript
}
# ---------------------------------------------------------------------------


def line(title: str) -> None:
    print(f"\n{'─' * 60}\n{title}\n{'─' * 60}")


# 1) SiteLens — SEO audit + tech stack
line(f"[1/5] SiteLens audit — {CONFIG['site']}")
try:
    audit = site_lens("/v1/audit", CONFIG["site"])
    print(
        f"SEO {audit.get('score')}/100 ({audit.get('grade')})"
        f" · HTTP {audit.get('httpStatus')} · {audit.get('elapsedMs')} ms"
    )
    print("title:", (audit.get("metadata") or {}).get("title"))
    print("stack:", ", ".join((audit.get("techStack") or {}).get("stack") or []) or "(none detected)")
except Exception as err:  # noqa: BLE001 — keep the other steps running
    print("SiteLens error:", err)

# 2) Google Ads Transparency — KR/JP creatives
line(f"[2/5] Google Ads Transparency — {CONFIG['ad_domain']}")
try:
    ads = run_actor(
        "google-ads-transparency-kr-jp",
        {
            "mode": "ads",
            "domains": [CONFIG["ad_domain"]],
            "regions": ["KR", "JP"],
            "format": "ALL",
            "maxAdsPerTarget": 20,
            "includeDetails": True,
            "includeAdCopy": True,
            "downloadMedia": False,
        },
        max_total_charge_usd=0.5,
    )
    print(f"{len(ads)} ads")
    for ad in ads[:5]:
        copy = str(ad.get("headline") or ad.get("description") or "(no text)")[:90]
        print(f" - [{ad.get('format')}] {copy} | last shown {ad.get('lastShown', '?')}")
except Exception as err:  # noqa: BLE001
    print("Google Ads actor error:", err)

# 3) Instagram Reels — transcript + hook
line("[3/5] Instagram Reels transcript & hook")
if not CONFIG["reels"]:
    print("skipped — add public reel URLs to CONFIG['reels']")
else:
    try:
        reels = run_actor(
            "instagram-reel-transcript-hook-extractor",
            {
                "reelUrls": CONFIG["reels"],
                "maxReels": len(CONFIG["reels"]),
                "hookSeconds": 3,
                "translateTo": "none",
            },
            max_total_charge_usd=0.5,
        )
        for r in reels:
            if r.get("status") != "SUCCEEDED":
                print(f" - x {r.get('errorCode')}: {r.get('errorMessage')}")
            else:
                print(f" - OK hook: {r.get('hook')} | {str(r.get('transcript') or '')[:120]}")
    except Exception as err:  # noqa: BLE001
        print("Reels actor error:", err)

# 4) Threads — keyword search
line(f"[4/5] Threads search — '{CONFIG['threads_query']}'")
try:
    rows = run_actor(
        "threads-scraper",
        {"mode": "search", "searchQueries": [CONFIG["threads_query"]], "maxPostsPerTarget": 20},
        max_total_charge_usd=0.25,
    )
    posts = [r for r in rows if r.get("type") == "post"]
    posts.sort(key=lambda p: (p.get("engagement") or {}).get("likeCount", 0) or 0, reverse=True)
    top = posts[0] if posts else {}
    print(
        f"{len(posts)} posts · top: ♥ {(top.get('engagement') or {}).get('likeCount', 0)}"
        f" — {str(top.get('text') or '')[:120]}"
    )
except Exception as err:  # noqa: BLE001
    print("Threads actor error:", err)

# 5) Audio / video transcript
line("[5/5] Audio / video transcript")
if not CONFIG["media_url"]:
    print("skipped — add a direct media file URL or podcast RSS feed to CONFIG['media_url']")
else:
    try:
        is_feed = bool(re.search(r"\.(xml|rss)(\?|$)", CONFIG["media_url"], re.I))
        items = run_actor(
            "audio-video-transcript-api",
            {
                "sources": [] if is_feed else [CONFIG["media_url"]],
                "podcastFeeds": [CONFIG["media_url"]] if is_feed else [],
                "maxEpisodesPerFeed": 1,
                "maxMinutesPerRun": 30,
                "language": "auto",
                "includeSummary": CONFIG["summary"],
                "summaryLanguage": "en",
                "outputFormats": ["srt"],
            },
            max_total_charge_usd=0.5,
        )
        for item in items:
            if item.get("status") != "SUCCEEDED":
                print(f" - x {item.get('errorCode')}: {item.get('errorMessage')}")
            else:
                summary = (item.get("summary") or {}).get("summary") or str(item.get("transcript") or "")[:160]
                print(f" - OK {item.get('minutesTranscribed')} min · {summary}")
    except Exception as err:  # noqa: BLE001
        print("Transcript actor error:", err)

print("\nDone. Approx. cost of a full run: $0.25–$0.40 (SiteLens is free on the 50-request plan).")
