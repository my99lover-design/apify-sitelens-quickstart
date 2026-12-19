#!/usr/bin/env node
// Apify actor: sebitlab/audio-video-transcript-api
// https://apify.com/sebitlab/audio-video-transcript-api
// From $4.50 / 1,000 audio minutes (pay per event) + $0.01 when a summary is produced.
//
// Usage:
//   node node/audio-video-transcript.mjs <media-or-rss-url> [more URLs...] [--summary] [--lang ko]
//
// Pass a DIRECT file URL (mp3, m4a, wav, flac, ogg, mp4, webm) or a podcast RSS feed —
// player pages (YouTube pages, podcast web pages) are rejected.
import { loadEnv, runActor, usage } from './_shared.mjs';

loadEnv();

const flag = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] || fallback : fallback;
};
const wantSummary = process.argv.includes('--summary');
const language = flag('--lang', 'auto');

const urls = process.argv
  .slice(2)
  .filter((a, i, all) => !a.startsWith('--') && !['--lang'].includes(all[i - 1]));

if (urls.length === 0) {
  usage('Usage: node node/audio-video-transcript.mjs <media-or-rss-url> [more URLs...] [--summary] [--lang ko]');
}

const isFeed = (u) => /\.(xml|rss)(\?|$)/i.test(u) || /\/(feed|rss)(\/|\?|$)/i.test(u);
const sources = urls.filter((u) => !isFeed(u));
const podcastFeeds = urls.filter(isFeed);

const items = await runActor(
  'audio-video-transcript-api',
  {
    sources,
    podcastFeeds,
    maxEpisodesPerFeed: 1,
    maxMinutesPerRun: 30,
    language,
    includeSummary: wantSummary,
    summaryLanguage: 'en',
    outputFormats: ['srt', 'vtt', 'txt'],
  },
  { maxTotalChargeUsd: 0.5 },
);

for (const item of items) {
  if (item.status !== 'SUCCEEDED') {
    console.log(`✗ ${item.url || item.source || '(input)'} — ${item.errorCode || 'FAILED'}: ${item.errorMessage || ''}`);
    continue;
  }
  console.log(`\n✓ ${item.title || item.url || '(item)'}`);
  console.log(`  ${item.language || '?'} · ${item.minutesTranscribed ?? '?'} min transcribed · truncated: ${item.truncated === true}`);
  console.log('  transcript:', String(item.transcript || '').replace(/\s+/g, ' ').slice(0, 300));
  if (item.srtKey) console.log('  files     :', [item.srtKey, item.vttKey, item.txtKey].filter(Boolean).join(', '));
  if (item.summary) {
    console.log('  summary   :', String(item.summary.summary || '').slice(0, 300));
    const chapters = (item.summary.chapters || []).map((c) => `${c.startSeconds}s ${c.title}`).join(' | ');
    if (chapters) console.log('  chapters  :', chapters);
  }
}
