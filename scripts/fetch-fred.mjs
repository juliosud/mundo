/* ============================================================
   fetch-fred.mjs: downloads the US section from FRED.
   ------------------------------------------------------------
   Reads the metric registry (js/sections/us.js), pulls each
   FRED series with the requested conversion, and writes
   data/us.js (window.MUNDO_DATA = {...}) for the site to read.

   Usage:  npm run fetch     (needs FRED_API_KEY in .env)
   ============================================================ */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try { process.loadEnvFile(path.join(root, '.env')); } catch { /* fall back to real env vars (e.g. GitHub secret) */ }
const KEY = process.env.FRED_API_KEY;
if (!KEY) { console.error('✗ Missing FRED_API_KEY. Put it in .env or set the environment variable.'); process.exit(1); }

/* ---------- Load the registry (same file the browser uses) ---------- */
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'js/sections/us.js'), 'utf8'), ctx);
const us = ctx.MUNDO.sections.find((s) => s.id === 'us');

/* ---------- History settings ---------- */
// Keep 10 years for every series (the longest chart range in the app).
// Request one extra year so year-over-year math has prior data to work with.
const HISTORY_YEARS = 10;
const LOOKBACK_YEARS = HISTORY_YEARS + 1;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function periodLabel(date, freq) {
  const [y, mo, d] = date.split('-').map(Number);
  if (freq === 'Quarterly') return `Q${Math.floor((mo - 1) / 3) + 1} ${y}`;
  if (freq === 'Monthly') return `${MONTHS[mo - 1]} ${y}`;
  if (freq === 'Weekly') return `w/e ${MONTHS[mo - 1]} ${d}`;
  return `${MONTHS[mo - 1]} ${d}, ${y}`;
}

const yearsAgo = (n) => { const d = new Date(); d.setFullYear(d.getFullYear() - n); return d.toISOString().slice(0, 10); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- FRED request ---------- */
async function observations(id, units, lookbackYears) {
  const url = new URL('https://api.stlouisfed.org/fred/series/observations');
  url.search = new URLSearchParams({
    series_id: id, api_key: KEY, file_type: 'json', units, observation_start: yearsAgo(lookbackYears),
  });
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(url);
    if (res.status === 429 || res.status >= 500) { await sleep(1500 * attempt); continue; }
    const body = await res.json();
    if (!res.ok) throw new Error(body.error_message || `HTTP ${res.status}`);
    // FRED uses "." for missing values
    return body.observations.filter((o) => o.value !== '.').map((o) => [o.date, Number(o.value)]);
  }
  throw new Error('FRED kept refusing (rate limit or server error)');
}

const round = (v) => Math.round(v * 10000) / 10000;

function pack(obs, freq, scale = 1) {
  const from = yearsAgo(HISTORY_YEARS);
  const hist = obs.filter(([d]) => d >= from).map(([d, v]) => [d, round(v * scale)]);
  if (!hist.length) throw new Error('no observations');
  const [date, value] = hist[hist.length - 1];
  const prev = hist[hist.length - 2] || [null, null];
  return { value, previous: prev[1], date, prevDate: prev[0], period: periodLabel(date, freq), history: hist };
}

/* ---------- Run ---------- */
const out = { generatedAt: new Date().toISOString(), source: 'FRED, Federal Reserve Bank of St. Louis', series: {}, extra: {}, errors: [] };
const jobs = [];

for (const g of us.groups) for (const mt of g.metrics) {
  if (!mt.fred) continue;
  const look = LOOKBACK_YEARS;
  if (mt.fred.range) {
    // Fed Funds target range: two series. "Previous" = the range before the last change.
    jobs.push([mt.id, async () => {
      const [lo, hi] = await Promise.all(mt.fred.range.map((id) => observations(id, 'lin', LOOKBACK_YEARS)));
      const p = pack(hi, mt.freq);
      const L = lo[lo.length - 1][1], H = hi[hi.length - 1][1];
      let k = hi.length - 1; while (k > 0 && hi[k][1] === H) k--;
      const changed = hi[k][1] !== H;
      const prevL = (lo.find(([d]) => d === hi[k][0]) || [null, null])[1];
      out.series[mt.id] = {
        ...p,
        display: `${L.toFixed(2)}–${H.toFixed(2)}`,
        previous: changed ? hi[k][1] : null,
        prevDate: changed ? hi[k][0] : null,
        prevDisplay: changed && prevL != null ? `${prevL.toFixed(2)}–${hi[k][1].toFixed(2)}` : null,
        lastChange: changed ? hi[k + 1][0] : null,
      };
    }]);
  } else {
    jobs.push([mt.id, async () => { out.series[mt.id] = pack(await observations(mt.fred.id, mt.fred.units, look), mt.freq, mt.fred.scale); }]);
  }
}
for (const [key, s] of Object.entries(us.extraSeries || {})) {
  jobs.push([key, async () => { out.extra[key] = pack(await observations(s.id, s.units, LOOKBACK_YEARS), s.freq); }]);
}

// Small concurrency pool: well under FRED's 120 requests/minute
let ok = 0;
async function worker() {
  while (jobs.length) {
    const [name, job] = jobs.shift();
    try { await job(); ok++; } catch (e) { out.errors.push(`${name}: ${e.message || e}`); }
  }
}
await Promise.all([worker(), worker(), worker(), worker()]);
const failed = out.errors.length;

// Nothing downloaded (bad key, FRED down): stop without overwriting the data file,
// so the site keeps showing the last good data.
if (ok === 0) {
  console.error('✗ No series downloaded. Keeping the existing data/us.js.');
  out.errors.forEach((e) => console.error('  ✗ ' + e));
  process.exit(1);
}

fs.mkdirSync(path.join(root, 'data'), { recursive: true });
fs.writeFileSync(
  path.join(root, 'data/us.js'),
  `/* Generated by scripts/fetch-fred.mjs. Do not edit by hand. */\nwindow.MUNDO_DATA = ${JSON.stringify(out)};\n`
);

console.log(`✓ ${ok} series downloaded${failed ? `, ✗ ${failed} failed` : ''} → data/us.js`);
out.errors.forEach((e) => console.log('  ✗ ' + e));
for (const [id, s] of Object.entries(out.series)) console.log(`  ${id.padEnd(10)} ${String(s.display ?? s.value).padStart(10)}   ${s.period}`);
// Partial failures are listed above and shown in the app (top-right pill tooltip),
// but don't block publishing the series that did download.
