// _shared.mjs — zero-dependency helpers shared by every Node.js example.
// Requires Node.js 18+ (global fetch).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Load KEY=VALUE lines from the repo-root `.env` (no dotenv package needed). */
export function loadEnv() {
  const envPath = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) return;
  for (const raw of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

export function requireEnv(name, hint) {
  const value = process.env[name];
  if (!value) {
    console.error(`Missing ${name}. ${hint || ''}`.trim());
    process.exit(1);
  }
  return value;
}

/**
 * Run one SebitLab Apify actor synchronously and return its dataset items.
 * POST https://api.apify.com/v2/acts/sebitlab~<actor>/run-sync-get-dataset-items
 *
 * The request stays open until the run finishes (max 5 min). For longer jobs,
 * start the run with POST /v2/acts/<id>/runs and read
 * GET /v2/datasets/<defaultDatasetId>/items afterwards.
 */
export async function runActor(actorSlug, input, { maxTotalChargeUsd } = {}) {
  const token = requireEnv(
    'APIFY_TOKEN',
    'Get one at https://console.apify.com/settings/integrations and put it in .env',
  );
  const cap = maxTotalChargeUsd ?? Number(process.env.MAX_TOTAL_CHARGE_USD || 0.5);

  const url = new URL(`https://api.apify.com/v2/acts/sebitlab~${actorSlug}/run-sync-get-dataset-items`);
  url.searchParams.set('token', token);
  if (Number.isFinite(cap) && cap > 0) url.searchParams.set('maxTotalChargeUsd', String(cap));

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Apify actor ${actorSlug} failed: HTTP ${res.status} — ${body.slice(0, 500)}`);
  }
  return res.json();
}

/** Call one SiteLens endpoint through the RapidAPI gateway. */
export async function siteLens(endpoint, target) {
  const key = requireEnv(
    'RAPIDAPI_KEY',
    'Subscribe to SiteLens (Free plan) on RapidAPI and copy your key from the Endpoints tab',
  );
  const host = process.env.SITELENS_HOST || 'sitelens.p.rapidapi.com';
  const url = new URL(`https://${host}${endpoint}`);
  url.searchParams.set('url', target);

  const res = await fetch(url, {
    headers: { 'X-RapidAPI-Key': key, 'X-RapidAPI-Host': host },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = data.error || {};
    const detail = [err.code, err.message].filter(Boolean).join(': ');
    throw new Error(`SiteLens ${endpoint} failed: HTTP ${res.status} ${detail}`.trim());
  }
  return data;
}

/** Print a short usage message and exit (used when a required argument is missing). */
export function usage(message) {
  console.error(message);
  process.exit(1);
}
