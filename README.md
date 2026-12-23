# apify-sitelens-quickstart

**SebitLab's Gumroad tools: AI Context Bundler Pro $9 one-time · All-in-One Bundle $19 · 30-day money-back guarantee.**
> **→ Direct checkout: https://lovelife465.gumroad.com/l/ai-context-bundler-pro?wanted=true · https://lovelife465.gumroad.com/l/ai-dev-bundle?wanted=true**

**Working Python & Node.js examples for 4 Apify actors + the SiteLens URL metadata API (RapidAPI).**
Copy `.env.example` → `.env`, paste two keys, and run one file per product — or `quickstart` to run all five.

No SDKs, no build step, no dependencies beyond Node 18+ (global `fetch`) or `requests` for Python.

| # | Product | What it returns | Pricing | Link |
|---|---------|-----------------|---------|------|
| 1 | **SiteLens** — URL Metadata & Tech Stack API (RapidAPI) | title, description, OpenGraph, Twitter Card, JSON-LD, tech stack (framework/CMS/hosting/analytics/payments), 0–100 SEO score + 18 checks | Free 50 req/month · $15/5,000 · $29/25,000 · $49/100,000 | https://rapidapi.com/박영진/api/sitelens-url-metadata-and-tech-stack |
| 2 | **Google Ads Transparency Scraper — KR/JP Media Download** (Apify) | public Google Ads Transparency creatives by domain / advertiser ID / advertiser name, KR & JP region filter, ad copy, media metadata, watch mode | from **$1.40 / 1,000 ads** | https://apify.com/sebitlab/google-ads-transparency-kr-jp |
| 3 | **Instagram Reels Transcript & Hook Extractor (KR/JP)** (Apify) | transcript, first-3s hook, SRT, on-screen text (OCR), Korean/Japanese translation | from **$10.00 / 1,000 reels** | https://apify.com/sebitlab/instagram-reel-transcript-hook-extractor |
| 4 | **Threads Scraper** (Apify) | profiles + posts, post + replies, keyword / #hashtag search | from **$0.80 / 1,000 posts** | https://apify.com/sebitlab/threads-scraper |
| 5 | **Audio / Video to Transcript API** (Apify) | timestamped transcript, SRT/VTT/TXT, summary + chapters (Whisper) | from **$4.50 / 1,000 audio minutes** | https://apify.com/sebitlab/audio-video-transcript-api |

> All four Apify actors are **pay-per-event**: you are charged only for delivered results (failed items are never charged), and every example passes `maxTotalChargeUsd` to cap a single run.

---

## Setup

```bash
git clone https://github.com/my99lover-design/apify-sitelens-quickstart.git
cd apify-sitelens-quickstart

cp .env.example .env
# edit .env:
#   APIFY_TOKEN   → https://console.apify.com/settings/integrations
#   RAPIDAPI_KEY  → RapidAPI → SiteLens → subscribe to Free → Endpoints tab
```

Requirements:

- **Node.js 18+** — no `npm install` needed (the `.mjs` scripts only use built-in `fetch`).
- **Python 3.9+** — `pip install -r requirements.txt` (only `requests`).

---

## Node.js examples

```bash
# 1) SiteLens — SEO audit (default: https://github.com)
node node/sitelens.mjs https://github.com /v1/audit
node node/sitelens.mjs https://vercel.com /v1/metadata
node node/sitelens.mjs https://www.cafe24.com /v1/techstack

# 2) Google Ads Transparency — KR/JP ads for a domain (default: oliveyoung.co.kr, 20 ads)
node node/google-ads.mjs oliveyoung.co.kr 20
node node/google-ads.mjs oliveyoung.co.kr --advertisers

# 3) Instagram Reels — transcript + hook for public reel URLs
node node/instagram-reels.mjs https://www.instagram.com/reel/<SHORTCODE>/ --translate ko

# 4) Threads — search / profile / post
node node/threads-scraper.mjs "oliveyoung" --mode search --max 20
node node/threads-scraper.mjs @zuck --mode profiles --max 30
node node/threads-scraper.mjs https://www.threads.com/@zuck/post/<CODE> --mode posts

# 5) Audio / video transcript — direct media URL or podcast RSS feed
node node/audio-video-transcript.mjs https://example.com/episode.mp3 --summary --lang ko
node node/audio-video-transcript.mjs https://feeds.example.com/show.xml --summary

# all five in one run (edit CONFIG at the top of the file first)
node node/quickstart.mjs
```

## Python examples

```bash
python3 python/sitelens.py https://github.com /v1/audit
python3 python/google_ads.py oliveyoung.co.kr 20
python3 python/instagram_reels.py https://www.instagram.com/reel/<SHORTCODE>/ --translate ko
python3 python/threads_scraper.py "oliveyoung" --mode search --max 20
python3 python/audio_video_transcript.py https://example.com/episode.mp3 --summary --lang ko

# all five in one run (edit CONFIG at the top of the file first)
python3 python/quickstart.py
```

---

## How the calls work

### SiteLens (RapidAPI)

```http
GET https://sitelens.p.rapidapi.com/v1/audit?url=https://github.com
X-RapidAPI-Key: <RAPIDAPI_KEY>
X-RapidAPI-Host: sitelens.p.rapidapi.com
```

| Endpoint | Returns |
|----------|---------|
| `GET /v1/metadata?url=` | title, description, canonical, favicon, OpenGraph, Twitter Card, JSON-LD, language, HTTP status, response time, redirects, bot-protection flag |
| `GET /v1/techstack?url=` | `framework`, `cms`, `hosting`, `analytics`, `payments` — each detection with `confidence` + `evidence` (includes Korean stacks: Cafe24, Toss Payments, PortOne, Naver Analytics, Kakao Pixel, …) |
| `GET /v1/audit?url=` | metadata + tech stack + SEO score (0–100, A–F) and 18 itemized checks |

Errors always look like `{ "ok": false, "error": { "code", "message", "hint" } }`
(`INVALID_URL` 400, `BLOCKED_URL` 403, `UPSTREAM_ERROR` 502, `UPSTREAM_TIMEOUT` 504, …).
Private/loopback addresses are rejected by SSRF protection — public URLs only.

Sample `/v1/audit` (trimmed):

```json
{
  "ok": true,
  "url": "https://gumroad.com/",
  "score": 91,
  "grade": "A",
  "summary": { "total": 18, "passed": 16, "warnings": 2, "failed": 0 },
  "techStack": { "stack": ["Ruby on Rails", "Cloudflare", "Gumroad"] }
}
```

### Apify actors — one synchronous endpoint for all four

```
POST https://api.apify.com/v2/acts/sebitlab~<actor-name>/run-sync-get-dataset-items?token=<APIFY_TOKEN>&maxTotalChargeUsd=0.5
Content-Type: application/json
```

The JSON body is the actor input; the response is the array of dataset items.
The sync call stays open until the run finishes (max 5 minutes). For longer jobs start a run with
`POST /v2/acts/sebitlab~<actor>/runs`, then poll and read
`GET /v2/datasets/<defaultDatasetId>/items`.

Each `node/*.mjs` / `python/*.py` file is a standalone example for one product, and `_shared.mjs` / `_shared.py`
holds the `runActor()` and `siteLens()` helpers shown in every snippet.

#### 1) `google-ads-transparency-kr-jp`

```json
{
  "mode": "ads",
  "domains": ["oliveyoung.co.kr"],
  "regions": ["KR", "JP"],
  "format": "ALL",
  "maxAdsPerTarget": 20,
  "includeDetails": true,
  "includeAdCopy": true,
  "downloadMedia": false,
  "watch": false
}
```

Item fields: `creativeId`, `advertiserId`, `advertiserName`, `format`, `firstShown`, `lastShown`, `headline`,
`description`, `displayUrl`, `media[]`, `transparencyUrl`.
`mode: "advertisers"` + `searchQueries` resolves advertiser IDs from names/domains ($0.002 per lookup);
`watch: true` keeps seen creative IDs in a named key-value store so scheduled runs return only new ads.

#### 2) `instagram-reel-transcript-hook-extractor`

```json
{
  "reelUrls": ["https://www.instagram.com/reel/<SHORTCODE>/"],
  "maxReels": 10,
  "hookSeconds": 3,
  "translateTo": "ko",
  "includeOnScreenText": false,
  "saveSrtFiles": true,
  "language": "auto"
}
```

Item fields: `status`, `hook`, `transcript`, `segments[]`, `language`, `caption`, `ownerUsername`,
`likeCount`, `commentCount`, `srtKey`, optional `onScreenText` and `translation`.
Private accounts / photo posts / silent reels come back as `FAILED` with `errorCode` and cost nothing.
`translateTo`: `none` | `ko` | `ja`. `language`: `auto` or an ISO-639-1 code (`ko`, `ja`, `en`, …).

#### 3) `threads-scraper`

```json
{
  "mode": "search",
  "searchQueries": ["oliveyoung", "#ai"],
  "maxPostsPerTarget": 20
}
```

Modes: `profiles` (`profiles: ["@zuck"]`, `profileTab: "threads" | "replies" | "media" | "reposts"`),
`posts` (`postUrls: ["https://www.threads.com/@user/post/<CODE>"]`, `maxRepliesPerPost: 50`),
`search` (keywords or `#hashtags`), `auto` (`startUrls` mixed).
Post rows carry `text`, `author.username`, `postedAt`, `engagement { likeCount, replyCount, repostCount, … }`, `url`.

#### 4) `audio-video-transcript-api`

```json
{
  "sources": ["https://example.com/episode.mp3"],
  "podcastFeeds": ["https://feeds.example.com/show.xml"],
  "maxMinutesPerRun": 30,
  "includeSummary": true,
  "summaryLanguage": "en",
  "outputFormats": ["srt"]
}
```

`sources` must be **direct media file URLs** (mp3, m4a, wav, flac, ogg, mp4, webm) — web player pages are rejected.
Item fields: `status`, `transcript`, `segments[]`, `language`, `minutesTranscribed`, `truncated`,
`srtKey` / `vttKey` / `txtKey`, and `summary { summary, keyPoints, chapters[] }` when enabled.

---

## What one run costs (pay-per-event)

| Call | Example | Approx. cost |
|------|---------|--------------|
| SiteLens `/v1/audit` | 1 request | **$0** on the Free plan (50/month) |
| Google Ads creatives | 20 ads | ≈ $0.03 |
| Instagram Reels | 1 reel (first 3 min) | ≈ $0.01 |
| Threads search | 20 posts | ≈ $0.02 |
| Transcript | 10 min + summary | ≈ $0.06 |
| **Full quickstart** | all of the above | **≈ $0.12–$0.40** |

Every example passes `maxTotalChargeUsd` (default `0.5`, override with `MAX_TOTAL_CHARGE_USD` in `.env`)
so a run stops before it can exceed the cap.

## Files

```
.
├── .env.example
├── package.json                 # npm scripts only — no dependencies
├── requirements.txt             # requests
├── node/
│   ├── _shared.mjs              # loadEnv, runActor, siteLens
│   ├── sitelens.mjs
│   ├── google-ads.mjs
│   ├── instagram-reels.mjs
│   ├── threads-scraper.mjs
│   ├── audio-video-transcript.mjs
│   └── quickstart.mjs           # all five in one run
└── python/
    ├── _shared.py
    ├── sitelens.py
    ├── google_ads.py
    ├── instagram_reels.py
    ├── threads_scraper.py
    ├── audio_video_transcript.py
    └── quickstart.py            # all five in one run
```

## Notes & limits

- Public data only. Respect the terms of service and copyright of the sites you process.
- Apify's sync endpoint caps at 5 minutes per request; for large jobs use the async run + dataset items flow.
- Threads returns one page per target for logged-out visitors (~15–30 posts); run on a schedule and keep new IDs for history.
- SiteLens does not run a headless browser, so client-rendered SPAs may return an empty `<head>`.
- `botProtection.detected = true` in a SiteLens response means the target served an anti-bot challenge, not that the API failed.

## License

MIT © 2026 SebitLab

---

## More SebitLab tools (Korean, 2026-12)

Independent, browser-first tools for Korean practitioners — no login, files stay in the browser:

| Tool | What it does | Link |
|---|---|---|
| **SellerCheck** | Coupang Wing / Naver Smart Store order vs settlement CSV·XLSX reconciliation (free sample, Pro $19) | https://sellercheck-kr.my99lover.workers.dev |
| **BidX-Ray** | Korean public procurement RFP (HWPX·PDF) toxic-clause scanner (Pro $29) | https://bidx-ray-kr.my99lover.workers.dev |
| **CarbonSnap** | SME Scope 1·2 and EU CBAM one-page report generator (Pro $39) | https://carbonsnap-kr.my99lover.workers.dev |
| **ChemGuard KR** | GHS secondary-container label 6-item check & MSDS submission-number checklist (Pro $29) | https://chemguard-kr.my99lover.workers.dev |
| **AIAct Ready** | EU AI Act Article 50 disclosure kit (Pro $39) | https://aiact-ready.my99lover.workers.dev |
| **DisputePack** | Chargeback evidence packet PDF generator (Pro $29) | https://disputepack.my99lover.workers.dev |

Each tool is independent and not affiliated with the marketplaces, agencies or platforms it references.
