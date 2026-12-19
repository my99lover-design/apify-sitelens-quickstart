#!/usr/bin/env node
// SiteLens (RapidAPI) — metadata, tech stack and SEO audit for any public URL.
//
// Usage:
//   node node/sitelens.mjs [url] [endpoint]
//     url       default: https://github.com
//     endpoint  /v1/audit (default) | /v1/metadata | /v1/techstack
//
// Free plan: 50 requests/month. Paid: $15/5,000 · $29/25,000 · $49/100,000.
import { loadEnv, siteLens } from './_shared.mjs';

loadEnv();

const target = process.argv[2] || 'https://github.com';
const endpoint = process.argv[3] || '/v1/audit';

const data = await siteLens(endpoint, target);

if (endpoint === '/v1/metadata') {
  console.log(
    JSON.stringify(
      {
        url: data.url,
        httpStatus: data.httpStatus,
        elapsedMs: data.elapsedMs,
        title: data.title,
        description: data.description,
        canonical: data.canonical,
        language: data.language,
        openGraph: data.openGraph,
        twitterCard: data.twitterCard,
        jsonLdTypes: data.jsonLd?.types,
        botProtection: data.botProtection,
      },
      null,
      2,
    ),
  );
} else if (endpoint === '/v1/techstack') {
  console.log(`${data.url} → HTTP ${data.httpStatus} · ${data.elapsedMs} ms`);
  console.log('stack  :', (data.stack || []).join(', ') || '(none detected)');
  for (const [category, items] of Object.entries(data.categories || {})) {
    const names = (items || []).map((d) => `${d.name} (${d.confidence})`).join(', ');
    console.log(`${category.padEnd(9)}: ${names || '-'}`);
  }
} else {
  console.log(`${data.url} → SEO ${data.score}/100 (${data.grade}) · HTTP ${data.httpStatus} · ${data.elapsedMs} ms`);
  const s = data.summary || {};
  console.log(`checks : ${s.passed ?? '?'} passed, ${s.warnings ?? '?'} warnings, ${s.failed ?? '?'} failed (of ${s.total ?? '?'})`);
  for (const check of data.checks || []) {
    if (check.status !== 'pass') console.log(`  [${check.status}] ${check.id}: ${check.message}`);
  }
  console.log('stack  :', (data.techStack?.stack || []).join(', ') || '(none detected)');
  console.log('title  :', data.metadata?.title);
}
