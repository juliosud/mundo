/* ============================================================
   analyse-us.mjs: AI analysis of the US economy page (Claude)
   ------------------------------------------------------------
   Reads data/us.js (FRED data) and the US registry, asks Claude
   to explain what is going on and why, and writes
   data/analysis-us.js (window.MUNDO_ANALYSIS.us) for the page.

   - Only calls the API when the US data changed since the last
     published analysis (same data → previous analysis is reused).
   - Never fails the deploy: on any problem the previous analysis
     (if any) is kept.

   Usage:  node scripts/analyse-us.mjs   (needs ANTHROPIC_API_KEY)
   ============================================================ */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try { process.loadEnvFile(path.join(root, '.env')); } catch { /* use real env vars (GitHub secret) */ }
const MODEL = 'claude-opus-5-5';
// In GitHub Actions, also emit an annotation so the outcome is visible on the run page
const note = (level, msg) => {
  (level === 'error' ? console.error : console.log)(msg);
  const kind = level === 'error' ? 'warning' : 'notice';
  if (process.env.GITHUB_ACTIONS) console.log(`::${kind} title=AI analysis::${String(msg).split(String.fromCharCode(10)).join(' ')}`);
};
const OUT = path.join(root, 'data/analysis-us.js');

/* ---------- Load registry + data (same files the browser uses) ---------- */
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['js/sections/us.js', 'js/sections/us-explain.js', 'data/us.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx);
}
const sec = ctx.MUNDO.sections.find((s) => s.id === 'us');
const DATA = ctx.MUNDO_DATA && ctx.MUNDO_DATA.us;
if (!DATA) { note('error', 'data/us.js not found: run npm run fetch first'); process.exit(0); }

/* ---------- Compact, factual input for the model ---------- */
const minusDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
const at = (hist, iso) => { for (let k = hist.length - 1; k >= 0; k--) if (hist[k][0] <= iso) return hist[k]; return null; };
const r = (v) => (v == null ? null : Math.round(v * 1000) / 1000);

// Keep history readable: month-end points for daily/weekly series, raw points otherwise
function condensed(hist, freq) {
  if (freq === 'Monthly') return hist.slice(-24);
  if (freq === 'Quarterly') return hist.slice(-12);
  const byMonth = new Map();
  for (const p of hist) byMonth.set(p[0].slice(0, 7), p);
  const monthly = [...byMonth.values()].slice(-24);
  const recent = hist.slice(-10);                 // plus the last 10 observations
  return [...monthly.filter((p) => p[0] < recent[0][0]), ...recent];
}

const metrics = [];
for (const g of sec.groups) for (const mt of g.metrics) {
  const d = DATA.series[mt.id];
  if (!d) continue;
  const h = d.history;
  const ref = (days) => { const p = at(h, minusDays(d.date, days)); return p ? { date: p[0], value: r(p[1]) } : null; };
  metrics.push({
    id: mt.id, name: mt.name, group: g.title, unit: mt.unit, frequency: mt.freq, source: mt.source,
    benchmark: mt.benchmark, definition: mt.explain ? mt.explain.what : mt.note,
    latest: { date: d.date, period: d.period, value: d.display || r(d.value) },
    previous: { date: d.prevDate, value: d.prevDisplay || r(d.previous) },
    ...(d.lastChange ? { lastPolicyChange: d.lastChange } : {}),
    about1MonthAgo: ref(30), about3MonthsAgo: ref(91), about12MonthsAgo: ref(365),
    history: condensed(h, mt.freq).map(([dt, v]) => [dt, r(v)]),
  });
}
if (DATA.extra && DATA.extra.DGS3MO) {
  const e = DATA.extra.DGS3MO;
  metrics.push({ id: 'DGS3MO', name: 'US Treasury 3-Month Bill', group: 'Interest Rates & Federal Reserve', unit: '%', frequency: 'Daily', source: 'US Treasury',
    latest: { date: e.date, value: r(e.value) }, history: condensed(e.history, 'Daily').map(([dt, v]) => [dt, r(v)]) });
}
const ids = new Set(metrics.map((m) => m.id));
const input = { dataDownloadedAt: DATA.generatedAt, metrics };
// Hash only the numbers (not the download time), so an unchanged dataset never triggers a new API call
const inputHash = crypto.createHash('sha256').update(JSON.stringify(metrics)).digest('hex').slice(0, 16);

/* ---------- Previous analysis (reuse when the data didn't change) ---------- */
async function previous() {
  try {
    let code;
    if (process.env.PREVIOUS_DATA_URL) {
      const res = await fetch(`${process.env.PREVIOUS_DATA_URL.replace(/\/$/, '')}/data/analysis-us.js`);
      if (!res.ok) return null;
      code = await res.text();
    } else if (fs.existsSync(OUT)) code = fs.readFileSync(OUT, 'utf8');
    else return null;
    const c = {}; c.window = c; vm.createContext(c); vm.runInContext(code, c);
    return (c.MUNDO_ANALYSIS && c.MUNDO_ANALYSIS.us) || null;
  } catch { return null; }
}
function write(obj) {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, `/* Generated by scripts/analyse-us.mjs (Claude). Do not edit by hand. */\n`
    + `window.MUNDO_ANALYSIS = window.MUNDO_ANALYSIS || {};\nwindow.MUNDO_ANALYSIS.us = ${JSON.stringify(obj)};\n`);
}

const prev = await previous();
// The API is called ONLY when explicitly requested by the user:
//   GitHub: "Run workflow" with "Run the AI analysis" ticked, or a commit message containing [run-analysis]
//   Locally: node scripts/analyse-us.mjs --run
const requested = process.env.RUN_AI_ANALYSIS === 'true' || process.argv.includes('--run');
if (!requested) {
  if (prev) write(prev);
  note('info', prev ? `AI analysis not requested: kept the published one from ${prev.generatedAt}` : 'AI analysis not requested (none published yet)');
  process.exit(0);
}
if (!process.env.ANTHROPIC_API_KEY) {
  if (prev) write(prev);
  note('error', 'ANTHROPIC_API_KEY not available to this run: AI analysis skipped' + (prev ? ' (kept the previous one)' : ''));
  process.exit(0);
}

/* ---------- Output schema ---------- */
const Evidence = z.array(z.string()).describe('ids of the metrics (from the data) that support this point');
const Analysis = z.object({
  headline: z.string().describe('One sentence, max 25 words: the single most important thing happening in the US economy now.'),
  cycle: z.object({
    phase: z.enum(['expansion', 'late cycle', 'slowdown', 'contraction', 'recovery']),
    confidence: z.enum(['low', 'medium', 'high']),
    explanation: z.string().describe('2-3 sentences: why the data points to this phase, and what argues against it.'),
  }),
  summary: z.string().describe('3-5 sentences: the overall picture across growth, inflation, labor and rates.'),
  themes: z.array(z.object({
    title: z.string().describe('Short title, max 8 words'),
    signal: z.enum(['positive', 'negative', 'mixed', 'neutral']).describe('For the US economy overall'),
    what: z.string().describe('What the data shows, 1-2 sentences, citing values and periods from the data.'),
    why: z.string().describe('Your explanation of the likely causes and economic mechanism, 2-3 sentences. Interpretation, clearly hedged.'),
    evidence: Evidence,
  })).describe('3 to 5 key themes, most important first'),
  fed: z.object({
    assessment: z.string().describe('2-3 sentences: where policy stands (target range, real policy rate vs inflation) and what the Treasury curve implies markets expect.'),
    evidence: Evidence,
  }),
  tensions: z.array(z.object({
    title: z.string(),
    explanation: z.string().describe('Signals that disagree with each other and how they might be reconciled, 1-2 sentences.'),
    evidence: Evidence,
  })).describe('0 to 3 conflicting signals in the data'),
  risks: z.array(z.object({
    title: z.string(),
    explanation: z.string().describe('1-2 sentences, grounded in the data.'),
    evidence: Evidence,
  })).describe('2 to 4 risks to watch'),
  watch: z.array(z.object({
    metric: z.string().describe('metric id'),
    why: z.string().describe('What to look for in the next release, 1 sentence.'),
  })).describe('3 to 5 indicators to watch next'),
  brazil: z.object({
    explanation: z.string().describe('2-4 sentences: what this US picture implies for Brazil, through rates, the dollar/BRL, commodities and risk appetite. Interpretation, hedged.'),
    evidence: Evidence,
  }),
});

const SYSTEM = `You are a senior macroeconomist. You write for a US-based financial professional who advises Brazilian institutional investors. They read MUNDO, a dashboard of official US economic data (FRED). Your job is to explain what is going on in the US economy and why, using only the data provided.

Rules:
- Ground every statement in the data. Any number you cite must appear in the data (or be a simple difference or ratio of numbers in it). Give the period with it (e.g. "Core PCE 3.3% YoY in Oct 2026").
- Separate what the data shows from your interpretation of why. For causes, explain the economic mechanism and hedge appropriately ("consistent with", "likely", "suggests"). Do not invent news, events, policy announcements, or data that is not provided. If the data cannot tell you why something happened, say so.
- Mind data timing: series have different latest dates and frequencies (e.g. CPI may lag PCE by a month; GDP is quarterly; claims are weekly). Don't treat older readings as current.
- Regional Fed surveys (Philly Fed, Empire State, Dallas Fed) are diffusion indexes where 0 is the expansion/contraction line. They stand in for ISM PMIs, which are not available.
- Spreads (2s10s, 3m10y) are in percentage points. Yields and inflation rates are in %.
- In "evidence" fields, list only metric ids that appear in the data.
- Be concise and specific. No investment recommendations, no price targets.`;

/* ---------- Call Claude ---------- */
const client = new Anthropic();
try {
  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,                           // non-streaming limit (larger values require streaming)
    thinking: { type: 'adaptive' },
    output_config: { effort: 'high', format: betaZodOutputFormat(Analysis) },
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',                        // if this model declines, the API re-runs the request on a fallback model
    system: SYSTEM,
    messages: [{
      role: 'user',
      content: `Here is the latest US economic data on the MUNDO dashboard (JSON). Today is ${new Date().toISOString().slice(0, 10)}.\n\n${JSON.stringify(input)}\n\nAnalyse it following the rules.`,
    }],
  });

  if (response.stop_reason === 'refusal' || !response.parsed_output) {
    throw new Error(`no analysis returned (stop_reason: ${response.stop_reason})`);
  }
  const a = response.parsed_output;
  // Keep only evidence ids that exist in the data
  const clean = (arr) => (arr || []).filter((id) => ids.has(id));
  a.themes.forEach((t) => { t.evidence = clean(t.evidence); });
  a.tensions.forEach((t) => { t.evidence = clean(t.evidence); });
  a.risks.forEach((t) => { t.evidence = clean(t.evidence); });
  a.fed.evidence = clean(a.fed.evidence);
  a.brazil.evidence = clean(a.brazil.evidence);
  a.watch = a.watch.filter((w) => ids.has(w.metric));

  write({
    generatedAt: new Date().toISOString(),
    model: response.model,
    dataDownloadedAt: DATA.generatedAt,
    inputHash,
    analysis: a,
    usage: { input: response.usage.input_tokens, output: response.usage.output_tokens },
  });
  note('info', `AI analysis written (${response.model}, ${response.usage.input_tokens} in / ${response.usage.output_tokens} out tokens)`);
  console.log(`  ${a.headline}`);
} catch (e) {
  if (e instanceof Anthropic.AuthenticationError) note('error', 'Invalid ANTHROPIC_API_KEY');
  else if (e instanceof Anthropic.RateLimitError) note('error', 'Rate limited by the Claude API');
  else if (e instanceof Anthropic.APIError) note('error', `Claude API error ${e.status}: ${e.message}`);
  else note('error', String(e.message || e));
  if (prev) { write(prev); console.error('  kept the previous analysis'); }
  process.exit(0);                               // never block the site deploy
}
