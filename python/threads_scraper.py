#!/usr/bin/env python3
"""Apify actor: sebitlab/threads-scraper
https://apify.com/sebitlab/threads-scraper
From $0.80 / 1,000 posts scraped (pay per event; duplicates skipped by dedupe are free).

Usage:
    python3 python/threads_scraper.py [query|@profile|post-url] [--mode search|profiles|posts] [--max 20]
      Search example : python3 python/threads_scraper.py "oliveyoung" --mode search --max 20
      Profile example: python3 python/threads_scraper.py @zuck --mode profiles --max 30
      Post example   : python3 python/threads_scraper.py https://www.threads.com/@zuck/post/<CODE> --mode posts
"""
from __future__ import annotations

import sys

from _shared import load_env, run_actor, usage

load_env()

argv = sys.argv[1:]


def flag(name: str, default: str) -> str:
    if name in argv:
        idx = argv.index(name)
        return argv[idx + 1] if idx + 1 < len(argv) else default
    return default


mode = flag("--mode", "search")
max_items = int(flag("--max", "20"))
skip = {"search", "profiles", "posts"}  # values consumed by flags
target = None
for i, a in enumerate(argv):
    if a.startswith("--"):
        continue
    if i > 0 and argv[i - 1].startswith("--"):
        continue
    target = a
    break

if not target:
    usage("Usage: python3 python/threads_scraper.py [query|@profile|post-url] [--mode search|profiles|posts] [--max 20]")

if mode == "profiles":
    actor_input = {
        "mode": "profiles",
        "profiles": [target],
        "profileTab": "threads",  # threads | replies | media | reposts
        "maxPostsPerTarget": max_items,
        "includeProfileInfo": True,
    }
elif mode == "posts":
    actor_input = {
        "mode": "posts",
        "postUrls": [target],
        "maxRepliesPerPost": 50,
        "includeReplies": True,
    }
else:
    actor_input = {
        "mode": "search",
        "searchQueries": [target],
        "maxPostsPerTarget": max_items,
    }

rows = run_actor("threads-scraper", actor_input, max_total_charge_usd=0.25)

posts = [r for r in rows if r.get("type") == "post"]
profiles = [r for r in rows if r.get("type") == "profile"]

for p in profiles:
    print(f"profile: @{p.get('username')} — {p.get('fullName', '')} · {p.get('followerCount', '?')} followers")

sorted_posts = sorted(posts, key=lambda p: (p.get("engagement") or {}).get("likeCount", 0) or 0, reverse=True)
print(f"\n{len(posts)} posts for '{target}' (mode: {mode})")
for p in sorted_posts[:10]:
    eng = p.get("engagement") or {}
    author = (p.get("author") or {}).get("username", "?")
    print(f" - @{author} · ♥ {eng.get('likeCount', 0)} · 💬 {eng.get('replyCount', 0)} · {p.get('url')}")
    text = " ".join(str(p.get("text") or "").split())
    print(f"   {text[:140]}")
