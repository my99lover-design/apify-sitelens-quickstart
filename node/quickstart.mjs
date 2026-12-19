#!/usr/bin/env node
// quickstart.mjs — run all five products in one go (Node.js 18+, no dependencies).
//
//   1. SiteLens (RapidAPI)         — SEO audit + tech stack         → node/sitelens.mjs
//   2. Apify google-ads-transparency-kr-jp                          → node/google-ads.mjs
//   3. Apify instagram-reel-transcript-hook-extractor               → node/instagram-reels.mjs
//   4. Apify threads-scraper                                        → node/threads-scraper.mjs
//   5. Apify audio-video-transcript-api                             → node/audio-video-transcript.mjs
//
// Fill in the CONFIG below, then:  node node/quickstart.mjs
// Every Apify call is capped with maxTotalChargeUsd so a run can never run away.
import { loadEnv, runActor, siteLens } from './_shared.mjs';

loadEnv();

// ---------------------------------------------------------------------------
// CONFIG — replace with the competitor / URLs you want to check
// ---------------------------------------------------------------------------
const CONFIG = {
  site: 'https://github.com', // any public URL (SiteLens, free tier: 50/month)
  adDomain: 'oliveyoung.co.kr', // Google Ads Transparency domain (KR/JP ads)
  reels: [], // e.g. ['https://www.instagram.com/reel/<SHORTCODE>/']  (leave [] to skip)
  threadsQuery: 'oliveyoung', // keyword or #hashtag for Threads search
  mediaUrl: '', // direct mp3/mp4 URL or podcast RSS feed (leave '' to skip)
  summary: true, // add an AI summary + chapters for the transcript
};
// ---------------------------------------------------------------------------

const line = (title) => console.log(`\n${'─'.repeat(60)}\n${title}\n${'─'.repeat(60)}`);

// 1) SiteLens — SEO audit + tech stack
line(`[1/5] SiteLens audit — ${CONFIG.site}`);
try {
  const audit = await siteLens('/v1/audit', CONFIG.site);
  console.log(`SEO ${audit.score}/100 (${audit.grade}) · HTTP ${audit.httpStatus} · ${audit.elapsedMs} ms`);
  console.log('title:', audit.metadata?.title);
  console.log('stack:', (audit.techStack?.stack || []).join(', ') || '(none detected)');
} catch (err) {
  console.error('SiteLens error:', err.message);
}

// 2) Google Ads Transparency — KR/JP creatives
line(`[2/5] Google Ads Transparency — ${CONFIG.adDomain}`);
try {
  const ads = await runActor(
    'google-ads-transparency-kr-jp',
    {
      mode: 'ads',
      domains: [CONFIG.adDomain],
      regions: ['KR', 'JP'],
      format: 'ALL',
      maxAdsPerTarget: 20,
      includeDetails: true,
      includeAdCopy: true,
      downloadMedia: false,
    },
    { maxTotalChargeUsd: 0.5 },
  );
  console.log(`${ads.length} ads`);
  for (const ad of ads.slice(0, 5)) {
    console.log(` - [${ad.format}] ${String(ad.headline || ad.description || '(no text)').slice(0, 90)} | last shown ${ad.lastShown || '?'}`);
  }
} catch (err) {
  console.error('Google Ads actor error:', err.message);
}

// 3) Instagram Reels — transcript + hook
line('[3/5] Instagram Reels transcript & hook');
if (CONFIG.reels.length === 0) {
  console.log('skipped — add public reel URLs to CONFIG.reels');
} else {
  try {
    const reels = await runActor(
      'instagram-reel-transcript-hook-extractor',
      { reelUrls: CONFIG.reels, maxReels: CONFIG.reels.length, hookSeconds: 3, translateTo: 'none' },
      { maxTotalChargeUsd: 0.5 },
    );
    for (const r of reels) {
      if (r.status !== 'SUCCEEDED') console.log(` - ✗ ${r.errorCode}: ${r.errorMessage}`);
      else console.log(` - ✓ hook: ${r.hook} | ${String(r.transcript || '').slice(0, 120)}`);
    }
  } catch (err) {
    console.error('Reels actor error:', err.message);
  }
}

// 4) Threads — keyword search
line(`[4/5] Threads search — "${CONFIG.threadsQuery}"`);
try {
  const rows = await runActor(
    'threads-scraper',
    { mode: 'search', searchQueries: [CONFIG.threadsQuery], maxPostsPerTarget: 20 },
    { maxTotalChargeUsd: 0.25 },
  );
  const posts = rows.filter((r) => r.type === 'post');
  const top = [...posts].sort((a, b) => (b.engagement?.likeCount || 0) - (a.engagement?.likeCount || 0))[0];
  console.log(`${posts.length} posts · top: ♥ ${top?.engagement?.likeCount ?? 0} — ${String(top?.text || '').slice(0, 120)}`);
} catch (err) {
  console.error('Threads actor error:', err.message);
}

// 5) Audio / video transcript
line('[5/5] Audio / video transcript');
if (!CONFIG.mediaUrl) {
  console.log('skipped — add a direct media file URL or podcast RSS feed to CONFIG.mediaUrl');
} else {
  try {
    const isFeed = /\.(xml|rss)(\?|$)/i.test(CONFIG.mediaUrl);
    const items = await runActor(
      'audio-video-transcript-api',
      {
        sources: isFeed ? [] : [CONFIG.mediaUrl],
        podcastFeeds: isFeed ? [CONFIG.mediaUrl] : [],
        maxEpisodesPerFeed: 1,
        maxMinutesPerRun: 30,
        language: 'auto',
        includeSummary: CONFIG.summary,
        summaryLanguage: 'en',
        outputFormats: ['srt'],
      },
      { maxTotalChargeUsd: 0.5 },
    );
    for (const item of items) {
      if (item.status !== 'SUCCEEDED') console.log(` - ✗ ${item.errorCode}: ${item.errorMessage}`);
      else console.log(` - ✓ ${item.minutesTranscribed} min · ${item.summary?.summary || String(item.transcript || '').slice(0, 160)}`);
    }
  } catch (err) {
    console.error('Transcript actor error:', err.message);
  }
}

console.log('\nDone. Approx. cost of a full run: $0.25–$0.40 (SiteLens is free on the 50-request plan).');
