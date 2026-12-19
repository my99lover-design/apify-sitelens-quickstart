#!/usr/bin/env node
// Apify actor: sebitlab/google-ads-transparency-kr-jp
// https://apify.com/sebitlab/google-ads-transparency-kr-jp
// From $1.40 / 1,000 ads scraped (pay per event).
//
// Usage:
//   node node/google-ads.mjs [domain] [maxAds] [--advertisers]
//     domain        default: oliveyoung.co.kr   (e.g. nike.com, rakuten.co.jp)
//     maxAds        default: 20
//     --advertisers look up advertiser IDs/names instead of ads ($0.002 per lookup)
import { loadEnv, runActor } from './_shared.mjs';

loadEnv();

const advertisersMode = process.argv.includes('--advertisers');
const positional = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const target = positional[0] || 'oliveyoung.co.kr';
const maxAds = Number(positional[1] || 20);

if (advertisersMode) {
  const found = await runActor(
    'google-ads-transparency-kr-jp',
    {
      mode: 'advertisers',
      searchQueries: [target],
    },
    { maxTotalChargeUsd: 0.2 },
  );
  console.log(`${found.length} advertiser lookup rows for "${target}"`);
  for (const row of found.slice(0, 10)) console.log(' -', JSON.stringify(row).slice(0, 300));
} else {
  const ads = await runActor(
    'google-ads-transparency-kr-jp',
    {
      mode: 'ads',
      domains: [target],
      regions: ['KR', 'JP'], // ISO alpha-2; leave [] for "anywhere"
      format: 'ALL', // ALL | TEXT | IMAGE | VIDEO
      maxAdsPerTarget: maxAds,
      includeDetails: true,
      includeAdCopy: true,
      downloadMedia: false, // true = save image creatives to the KV store (+$0.003/file)
      watch: false, // true on a schedule = only new ads are returned and charged
    },
    { maxTotalChargeUsd: 0.5 },
  );

  const byFormat = ads.reduce((acc, ad) => {
    acc[ad.format || 'unknown'] = (acc[ad.format || 'unknown'] || 0) + 1;
    return acc;
  }, {});

  console.log(`${ads.length} ads for ${target} (KR/JP)`, byFormat);
  for (const ad of ads.slice(0, 10)) {
    const copy = ad.headline || ad.description || '(no text)';
    console.log(` - [${ad.format}] ${String(copy).slice(0, 90)} | last shown ${ad.lastShown || '?'} | ${ad.advertiserName || ''}`);
  }
}
