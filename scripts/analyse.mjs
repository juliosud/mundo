/* ============================================================
   analyse.mjs: AI analysis of the Economy pages (Claude)
   ------------------------------------------------------------
   Usage:  node scripts/analyse.mjs us br [--run]
   For each region:
     1. Research: Claude searches the web for recent context the
        data can't show (central-bank decisions and statements,
        market expectations, upcoming events, major news), and
        returns short notes with sources.
     2. Write: Claude reads the official data on the page plus those
        notes and writes a short, plain-English read for a prime
        broker covering Brazilian institutional clients.
   Output: data/analysis-<region>.js (window.MUNDO_ANALYSIS[region]).

   The API is called ONLY when explicitly requested (RUN_AI_ANALYSIS
   =true in GitHub, or --run locally). Otherwise, and on any error,
   the published analysis is kept. Never fails the deploy.
   ============================================================ */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try { process.loadEnvFile(path.join(root, '.env')); } catch { /* use real env vars (GitHub secret) */ }
const MODEL = 'claude-opus-5-5';
const TODAY = new Date().toISOString().slice(0, 10);
const note = (level, msg) => {
  (level === 'error' ? console.error : console.log)(msg);
  const kind = level === 'error' ? 'warning' : 'notice';
  if (process.env.GITHUB_ACTIONS) console.log(`::${kind} title=AI analysis::${String(msg).split(String.fromCharCode(10)).join(' ')}`);
};

/* ---------- Regions ---------- */
const REGIONS = {
  us: {
    name: 'United States',
    files: ['js/sections/us.js', 'js/sections/us-explain.js', 'js/sections/economy-layout.js'],
    dataNote: 'Official US data from FRED (Federal Reserve Bank of St. Louis), plus the ISM PMIs (from ISM press releases). Regional Fed surveys (Philly, Empire, Dallas) are diffusion indexes centred on 0; ISM PMIs are centred on 50.',
    research: `Research the US economy and Federal Reserve as of today. Find:
- The latest FOMC decision and statement, the latest minutes, and what Fed officials have signalled recently.
- What markets price for the next FOMC meetings (fed funds futures / CME FedWatch probabilities) and for the next year.
- The next key dates (FOMC, CPI, payrolls, PCE) and consensus forecasts for the next releases if available.
- Major recent developments moving US growth, inflation or Treasury yields (fiscal, tariffs, energy, labor, markets).
- Anything that matters for Brazil (dollar, US yields, risk appetite, commodities).`,
  },
  br: {
    name: 'Brazil',
    files: ['js/sections/br.js', 'js/sections/economy-layout.js'],
    dataNote: 'Official Brazilian data from Banco Central do Brasil (SGS and the Focus survey), IBGE (SIDRA) and Tesouro Nacional. In the BCB NFSP convention, a positive primary or nominal result is a DEFICIT. Tesouro fixed-rate yields stand in for DI futures (B3 data is licensed).',
    research: `Research Brazil's economy, the Banco Central do Brasil and Brazilian markets as of today. Find:
- The latest Copom decision, statement and minutes (ata): the policy message and any guidance on the next steps.
- The latest Focus survey (inflation, Selic, GDP, FX expectations) and what the DI futures curve prices for the Selic.
- Fiscal news: the fiscal framework (arcabouço), primary targets, budget, government spending, debt trajectory.
- Politics and policy that move markets (government, Congress, elections), and the main drivers of the real (BRL) recently.
- The next key dates (next Copom meeting, IPCA, GDP) and how foreign investors are positioned or flowing.`,
  },
};

const regions = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!regions.length) regions.push('us', 'br');
const requested = process.env.RUN_AI_ANALYSIS === 'true' || process.argv.includes('--run');

/* ---------- Helpers ---------- */
const minusDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
const at = (hist, iso) => { for (let k = hist.length - 1; k >= 0; k--) if (hist[k][0] <= iso) return hist[k]; return null; };
const r = (v) => (v == null ? null : Math.round(v * 1000) / 1000);
function condensed(hist, freq) {                 // month-end points for daily/weekly series, raw otherwise
  if (freq === 'Monthly') return hist.slice(-24);
  if (freq === 'Quarterly') return hist.slice(-12);
  const byMonth = new Map();
  for (const p of hist) byMonth.set(p[0].slice(0, 7), p);
  const monthly = [...byMonth.values()].slice(-24);
  const recent = hist.slice(-10);
  return [...monthly.filter((p) => p[0] < recent[0][0]), ...recent];
}
const outFile = (id) => path.join(root, `data/analysis-${id}.js`);
async function previous(id) {
  try {
    let code;
    if (process.env.PREVIOUS_DATA_URL) {
      const res = await fetch(`${process.env.PREVIOUS_DATA_URL.replace(/\/$/, '')}/data/analysis-${id}.js`);
      if (!res.ok) return null;
      code = await res.text();
    } else if (fs.existsSync(outFile(id))) code = fs.readFileSync(outFile(id), 'utf8');
    else return null;
    const c = {}; c.window = c; vm.createContext(c); vm.runInContext(code, c);
    return (c.MUNDO_ANALYSIS && c.MUNDO_ANALYSIS[id]) || null;
  } catch { return null; }
}
function write(id, obj) {
  fs.mkdirSync(path.dirname(outFile(id)), { recursive: true });
  fs.writeFileSync(outFile(id), `/* Generated by scripts/analyse.mjs (Claude). Do not edit by hand. */\n`
    + `window.MUNDO_ANALYSIS = window.MUNDO_ANALYSIS || {};\nwindow.MUNDO_ANALYSIS.${id} = ${JSON.stringify(obj)};\n`);
}

function loadInput(id) {
  const R = REGIONS[id];
  const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
  for (const f of [...R.files, `data/${id}.js`]) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx);
  const sec = ctx.MUNDO.sections.find((s) => s.id === id);
  const DATA = ctx.MUNDO_DATA && ctx.MUNDO_DATA[id];
  if (!DATA) throw new Error(`data/${id}.js not found: run npm run fetch first`);
  const metrics = [];
  for (const g of sec.groups) for (const mt of g.metrics) {
    const d = DATA.series[mt.id];
    if (!d) continue;
    const h = d.history;
    const ref = (days) => { const p = at(h, minusDays(d.date, days)); return p ? { date: p[0], value: r(p[1]) } : null; };
    metrics.push({
      id: mt.id, name: mt.name, section: g.title, headline: !!mt.core, unit: mt.unit, frequency: mt.freq, source: mt.source,
      benchmark: mt.benchmark, definition: mt.explain ? mt.explain.what : mt.note,
      latest: { date: d.date, period: d.period, value: d.display || r(d.value) },
      previous: { date: d.prevDate, value: d.prevDisplay || r(d.previous) },
      ...(d.lastChange ? { lastPolicyChange: d.lastChange } : {}),
      about3MonthsAgo: ref(91), about12MonthsAgo: ref(365),
      history: condensed(h, mt.freq).map(([dt, v]) => [dt, r(v)]),
    });
  }
  const extra = {};
  if (DATA.fomc) extra.fomcCalendar = { lastDecision: DATA.fomc.last, nextDecisions: DATA.fomc.next };
  return { R, DATA, metrics, ids: new Set(metrics.map((m) => m.id)), extra };
}

/* ---------- Output schema (short by design) ---------- */
const Evidence = z.array(z.string()).describe('ids of metrics from the data that support this point (may be empty for news-based points)');
const Analysis = z.object({
  headline: z.string().describe('One sentence, max 20 words, plain English: the single most important thing right now.'),
  digest: z.array(z.string().describe('Max 18 words, plain English, with the key number or date.'))
    .describe('The daily digest, read in 10 seconds. Exactly 3 lines: (1) the big picture today, (2) what happens next and when, (3) what it means for Brazilian institutional clients.'),
  regime: z.object({
    label: z.string().describe('2-5 words describing the state of the economy, e.g. "Slowing, inflation sticky".'),
    tone: z.enum(['positive', 'negative', 'mixed']),
  }),
  reading: z.array(z.object({
    point: z.string().describe('What is happening, max 30 words, with the key number and its period.'),
    why: z.string().describe('Why, max 30 words: the cause or mechanism in plain English.'),
    evidence: Evidence,
  })).describe('Exactly 3 points: the reading of the economy, most important first.'),
  warnings: z.array(z.object({
    title: z.string().describe('Max 6 words'),
    detail: z.string().describe('Max 30 words: what could go wrong and the sign to watch.'),
    evidence: Evidence,
  })).describe('1 to 3 warnings.'),
  expectations: z.array(z.object({
    what: z.string().describe('Max 12 words, e.g. "Copom: hold at 13.75% on Dec 10".'),
    detail: z.string().describe('Max 30 words: what is expected and what would surprise.'),
    when: z.string().describe('Date or period if known, else empty string.'),
  })).describe('2 to 4 items: what the central bank, the market and forecasters expect next.'),
  clients: z.array(z.string().describe('Max 35 words.')).describe('2 to 3 talking points for Brazilian institutional clients: how this transmits to what they care about (BRL, local rates and the DI curve, carry, US rates, equities, flows). Informational, not recommendations.'),
  terms: z.array(z.object({
    term: z.string(),
    meaning: z.string().describe('Max 20 words, plain English.'),
  })).describe('0 to 4 jargon terms used above that a non-expert may not know.'),
});

const SYSTEM = `You write MUNDO's economy brief. The reader is a prime broker at a global investment bank who covers Brazilian institutional clients (asset managers, pension funds, banks) from the US. They are an engineer, smart but not a macro expert, and they want to be ahead of the game in client conversations.

Style:
- To the point. Short sentences, plain English, no filler. Respect every word limit in the schema.
- Lead with what matters for markets and for Brazilian institutional investors.
- Explain jargon briefly where used, and list it in "terms".

Accuracy:
- The official data on the page (JSON) is the ground truth for numbers. Cite numbers with their period. Any number you cite must come from the data or from the research notes.
- The research notes come from a web search and may contain errors or be dated. Use them for context the data cannot show (decisions, statements, market pricing, consensus, upcoming dates, news). If the notes and the data disagree on a number, use the data.
- Don't invent events, quotes, dates or forecasts. If something is uncertain, say so briefly.
- Mind data timing: series have different latest dates and frequencies.
- In "evidence", list only metric ids that appear in the data.
- Informational only: no buy/sell recommendations, no price targets.`;

/* ---------- Claude calls ---------- */
const client = new Anthropic();

// 1. Research with web search (server tool). Handles pause_turn by continuing the turn.
async function research(id, R) {
  const messages = [{ role: 'user', content: `Today is ${TODAY}.\n${R.research}\n\nUse web search. Prefer official sources (central bank, statistics agency, treasury) and major financial press from the last few weeks. Then write compact research notes (max 450 words, bullet points), each bullet with its date and the source name. Facts only, no opinions.` }];
  const sources = new Map();
  let response, usage = { input: 0, output: 0, searches: 0 };
  for (let turn = 0; turn < 6; turn++) {
    response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      thinking: { type: 'adaptive' },
      output_config: { effort: 'medium' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      tools: [{ type: 'web_search_20260209', name: 'web_search', max_uses: 8 }],
      messages,
    });
    usage.input += response.usage.input_tokens; usage.output += response.usage.output_tokens;
    usage.searches += (response.usage.server_tool_use && response.usage.server_tool_use.web_search_requests) || 0;
    for (const b of response.content) {
      if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) {
        for (const x of b.content) if (x.type === 'web_search_result' && x.url) sources.set(x.url, x.title || x.url);
      }
    }
    if (response.stop_reason !== 'pause_turn') break;
    messages.push({ role: 'assistant', content: response.content });
  }
  if (response.stop_reason === 'refusal') throw new Error('research declined');
  const notes = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
  if (!notes) throw new Error(`research returned no notes (stop_reason: ${response.stop_reason})`);
  // Keep the sources the notes actually relied on first; cap the list
  const cited = new Map();
  for (const b of response.content) if (b.type === 'text' && Array.isArray(b.citations)) {
    for (const c of b.citations) if (c.url) cited.set(c.url, c.title || c.url);
  }
  const list = [...cited.entries(), ...[...sources.entries()].filter(([u]) => !cited.has(u))].slice(0, 12)
    .map(([url, title]) => ({ url, title }));
  return { notes, sources: list, usage };
}

// 2. Write the brief (structured output, no tools)
async function writeBrief(id, input, notes) {
  const { R, DATA, metrics, extra } = input;
  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    thinking: { type: 'adaptive' },
    output_config: { effort: 'high', format: betaZodOutputFormat(Analysis) },
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: SYSTEM,
    messages: [{
      role: 'user',
      content: `Region: ${R.name}. Today is ${TODAY}.\n${R.dataNote}\nMetrics marked "headline": true are the ones shown at the top of the page.\n\n`
        + `OFFICIAL DATA (JSON, downloaded ${DATA.generatedAt}):\n${JSON.stringify({ metrics, ...extra })}\n\n`
        + `RESEARCH NOTES (web search, ${TODAY}; may contain errors):\n${notes}\n\nWrite the brief.`,
    }],
  });
  if (response.stop_reason === 'refusal' || !response.parsed_output) throw new Error(`no brief returned (stop_reason: ${response.stop_reason})`);
  return response;
}

/* ---------- Run ---------- */
for (const id of regions) {
  if (!REGIONS[id]) { note('error', `unknown region "${id}"`); continue; }
  const prev = await previous(id);
  const keep = (msg) => { if (prev) write(id, prev); note('error', `${id}: ${msg}${prev ? ' (kept the previous analysis)' : ''}`); };
  if (!requested) {
    if (prev) write(id, prev);
    note('info', prev ? `${id}: AI analysis not requested, kept the one from ${prev.generatedAt}` : `${id}: AI analysis not requested (none published yet)`);
    continue;
  }
  if (!process.env.ANTHROPIC_API_KEY) { keep('ANTHROPIC_API_KEY not available to this run'); continue; }
  try {
    const input = loadInput(id);
    const res = await research(id, input.R);
    const response = await writeBrief(id, input, res.notes);
    const a = response.parsed_output;
    const clean = (arr) => (arr || []).filter((x) => input.ids.has(x));
    a.reading.forEach((x) => { x.evidence = clean(x.evidence); });
    a.warnings.forEach((x) => { x.evidence = clean(x.evidence); });
    write(id, {
      version: 2,
      generatedAt: new Date().toISOString(),
      model: response.model,
      dataDownloadedAt: input.DATA.generatedAt,
      analysis: a,
      research: { notes: res.notes, sources: res.sources },
      usage: { input: res.usage.input + response.usage.input_tokens, output: res.usage.output + response.usage.output_tokens, searches: res.usage.searches },
    });
    note('info', `${id}: AI analysis written (${response.model}; ${res.usage.searches} searches; ${res.usage.input + response.usage.input_tokens} in / ${res.usage.output + response.usage.output_tokens} out tokens)`);
    console.log(`  ${a.headline}`);
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) keep('invalid ANTHROPIC_API_KEY');
    else if (e instanceof Anthropic.RateLimitError) keep('rate limited by the Claude API');
    else if (e instanceof Anthropic.APIError) keep(`Claude API error ${e.status}: ${e.message}`);
    else keep(String(e.message || e));
  }
}
process.exit(0);                                 // never block the site deploy
