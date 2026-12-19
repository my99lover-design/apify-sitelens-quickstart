#!/usr/bin/env node
// Apify actor: sebitlab/threads-scraper
// https://apify.com/sebitlab/threads-scraper
// From $0.80 / 1,000 posts scraped (pay per event; duplicates skipped by dedupe are free).
//
// Usage:
//   node node/threads-scraper.mjs [query|@profile|post-url] [--mode search|profiles|posts] [--max 20]
//     Search example : node node/threads-scraper.mjs "oliveyoung" --mode search --max 20
//     Profile example: node node/threads-scraper.mjs @zuck --mode profiles --max 30
//     Post example   : node node/threads-scraper.mjs https://www.threads.com/@zuck/post/<CODE> --mode posts
import { loadEnv, runActor, usage } from './_shared.mjs';

loadEnv();

const flag = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] || fallback : fallback;
};

const target = process.argv.slice(2).find((a, i, all) => !a.startsWith('--') && !['--mode', '--max'].includes(all[i - 1]));
if (!target) {
  usage('Usage: node node/threads-scraper.mjs [query|@profile|post-url] [--mode search|profiles|posts] [--max 20]');
}
const mode = flag('--mode', 'search');
const max = Number(flag('--max', 20));

let input;
if (mode === 'profiles') {
  input = {
    mode: 'profiles',
    profiles: [target],
    profileTab: 'threads', // threads | replies | media | reposts
    maxPostsPerTarget: max,
    includeProfileInfo: true,
  };
} else if (mode === 'posts') {
  input = {
    mode: 'posts',
    postUrls: [target],
    maxRepliesPerPost: 50,
    includeReplies: true,
  };
} else {
  input = {
    mode: 'search',
    searchQueries: [target],
    maxPostsPerTarget: max,
  };
}

const rows = await runActor('threads-scraper', input, { maxTotalChargeUsd: 0.25 });

const posts = rows.filter((r) => r.type === 'post');
const profiles = rows.filter((r) => r.type === 'profile');

for (const p of profiles) {
  console.log(`profile: @${p.username} — ${p.fullName || ''} · ${p.followerCount ?? '?'} followers`);
}

const sorted = [...posts].sort((a, b) => (b.engagement?.likeCount || 0) - (a.engagement?.likeCount || 0));
console.log(`\n${posts.length} posts for "${target}" (mode: ${mode})`);
for (const p of sorted.slice(0, 10)) {
  const likes = p.engagement?.likeCount ?? 0;
  const replies = p.engagement?.replyCount ?? 0;
  console.log(` - @${p.author?.username || '?'} · ♥ ${likes} · 💬 ${replies} · ${p.url}`);
  console.log(`   ${String(p.text || '').replace(/\s+/g, ' ').slice(0, 140)}`);
}
