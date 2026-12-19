#!/usr/bin/env python3
"""Apify actor: sebitlab/audio-video-transcript-api
https://apify.com/sebitlab/audio-video-transcript-api
From $4.50 / 1,000 audio minutes (pay per event) + $0.01 when a summary is produced.

Usage:
    python3 python/audio_video_transcript.py <media-or-rss-url> [more URLs...] [--summary] [--lang ko]

Pass a DIRECT file URL (mp3, m4a, wav, flac, ogg, mp4, webm) or a podcast RSS feed —
player pages (YouTube pages, podcast web pages) are rejected.
"""
from __future__ import annotations

import re
import sys

from _shared import load_env, run_actor, usage

load_env()

argv = sys.argv[1:]
want_summary = "--summary" in argv
argv = [a for a in argv if a != "--summary"]

language = "auto"
if "--lang" in argv:
    idx = argv.index("--lang")
    language = argv[idx + 1] if idx + 1 < len(argv) else "auto"
    del argv[idx : idx + 2]

urls = [a for a in argv if not a.startswith("--")]
if not urls:
    usage("Usage: python3 python/audio_video_transcript.py <media-or-rss-url> [more URLs...] [--summary] [--lang ko]")


def is_feed(url: str) -> bool:
    return bool(re.search(r"\.(xml|rss)(\?|$)", url, re.I) or re.search(r"/(feed|rss)(/|\?|$)", url, re.I))


sources = [u for u in urls if not is_feed(u)]
podcast_feeds = [u for u in urls if is_feed(u)]

items = run_actor(
    "audio-video-transcript-api",
    {
        "sources": sources,
        "podcastFeeds": podcast_feeds,
        "maxEpisodesPerFeed": 1,
        "maxMinutesPerRun": 30,
        "language": language,
        "includeSummary": want_summary,
        "summaryLanguage": "en",
        "outputFormats": ["srt", "vtt", "txt"],
    },
    max_total_charge_usd=0.5,
)

for item in items:
    if item.get("status") != "SUCCEEDED":
        print(f"x {item.get('url') or item.get('source') or '(input)'} — {item.get('errorCode', 'FAILED')}: {item.get('errorMessage', '')}")
        continue
    print(f"\nOK {item.get('title') or item.get('url') or '(item)'}")
    print(
        f"  {item.get('language', '?')} · {item.get('minutesTranscribed', '?')} min transcribed"
        f" · truncated: {item.get('truncated') is True}"
    )
    transcript = " ".join(str(item.get("transcript") or "").split())
    print("  transcript:", transcript[:300])
    files = [item.get(k) for k in ("srtKey", "vttKey", "txtKey") if item.get(k)]
    if files:
        print("  files     :", ", ".join(files))
    summary = item.get("summary") or {}
    if summary:
        print("  summary   :", str(summary.get("summary") or "")[:300])
        chapters = " | ".join(f"{c.get('startSeconds')}s {c.get('title')}" for c in (summary.get("chapters") or []))
        if chapters:
            print("  chapters  :", chapters)
