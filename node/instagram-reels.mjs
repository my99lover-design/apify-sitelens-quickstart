#!/usr/bin/env node
// Apify actor: sebitlab/instagram-reel-transcript-hook-extractor
// https://apify.com/sebitlab/instagram-reel-transcript-hook-extractor
// From $10.00 / 1,000 reels transcribed (pay per event; failed reels are free).
//
// Usage:
//   node node/instagram-reels.mjs <reel-url> [reel-url...] [--translate ko|ja]
//
// Accepts instagram.com/reel/<code>/ , /reels/<code>/ , /p/<code>/ or a bare shortcode.
import { loadEnv, runActor, usage } from './_shared.mjs';

loadEnv();

const translateIdx = process.argv.indexOf('--translate');
const translateTo = translateIdx > -1 ? process.argv[translateIdx + 1] || 'none' : 'none';
const urls = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && all[i - 1] !== '--translate');

if (urls.length === 0) {
  usage('Usage: node node/instagram-reels.mjs <reel-url> [reel-url...] [--translate ko|ja]');
}

const items = await runActor(
  'instagram-reel-transcript-hook-extractor',
  {
    reelUrls: urls,
    maxReels: Math.min(urls.length, 50),
    hookSeconds: 3, // the opening seconds that decide retention
    translateTo: ['ko', 'ja'].includes(translateTo) ? translateTo : 'none',
    includeOnScreenText: false, // true = OCR over frames (extra event when text is found)
    saveSrtFiles: true,
    language: 'auto', // 'ko' / 'ja' improves accuracy for KR/JP reels
    maxVideoMegabytes: 80,
  },
  { maxTotalChargeUsd: 0.5 },
);

for (const item of items) {
  if (item.status !== 'SUCCEEDED') {
    console.log(`✗ ${item.url || '(input)'} — ${item.errorCode || 'FAILED'}: ${item.errorMessage || ''}`);
    continue;
  }
  console.log(`\n✓ ${item.ownerUsername || ''} ${item.url || ''}`.trim());
  console.log('  hook      :', item.hook);
  console.log('  language  :', item.language, '| likes:', item.likeCount ?? 0, '| comments:', item.commentCount ?? 0);
  console.log('  transcript:', String(item.transcript || '').replace(/\s+/g, ' ').slice(0, 300));
  if (item.srtKey) console.log('  srt key   :', item.srtKey, '(in the run key-value store)');
  if (item.translation) console.log(`  ${item.translation.language}      :`, String(item.translation.text || '').slice(0, 200));
}
