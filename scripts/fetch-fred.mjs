/* ============================================================
   fetch-fred.mjs: downloads every data-backed section
   (FRED, Banco Central do Brasil SGS, Tesouro Nacional open data).
   ------------------------------------------------------------
   Reads the section registries (js/sections/*.js), pulls each
   FRED series with the requested conversion, and writes one file
   per section: data/<sectionId>.js →
     window.MUNDO_DATA = window.MUNDO_DATA || {};
     window.MUNDO_DATA['<sectionId>'] = {...};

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

/* ---------- Load the registries (same files the browser uses) ---------- */
const REGISTRIES = ['js/sections/us.js', 'js/sections/br.js', 'js/sections/eu.js', 'js/sections/flows.js', 'js/sections/assets.js'];
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
for (const f of REGISTRIES) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx);
const sections = ctx.MUNDO.sections.filter((s) => s.groups.some((g) => g.metrics.some((m) => m.fred || m.bcb || m.tesouro || m.ptax || m.dxy)));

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

/* ---------- FRED request (same series+units requested once per run) ---------- */
const cache = new Map();
function observations(id, units = 'lin') {
  const key = `${id}|${units}`;
  if (!cache.has(key)) cache.set(key, request(id, units));
  return cache.get(key);
}
async function request(id, units) {
  const url = new URL('https://api.stlouisfed.org/fred/series/observations');
  url.search = new URLSearchParams({
    series_id: id, api_key: KEY, file_type: 'json', units, observation_start: yearsAgo(LOOKBACK_YEARS),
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

/* ---------- Banco Central do Brasil: SGS open-data API (no key) ---------- */
const ddmmyyyy = (iso) => iso.split('-').reverse().join('/');
const toIso = (br) => br.split('/').reverse().join('-');
async function bcb(code) {
  const today = new Date().toISOString().slice(0, 10);
  const from = yearsAgo(HISTORY_YEARS);       // SGS allows at most 10 years per request for daily series
  const url = `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${code}/dados?formato=json&dataInicial=${ddmmyyyy(from)}&dataFinal=${ddmmyyyy(today)}`;
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (res.status === 429 || res.status >= 500) { await sleep(2000 * attempt); continue; }
    if (!res.ok) throw new Error(`BCB HTTP ${res.status}`);
    const rows = await res.json();
    return rows.map((r) => [toIso(r.data), Number(r.valor)])
      .filter(([d, v]) => d <= today && Number.isFinite(v));   // Selic target lists future days; keep up to today
  }
  throw new Error('BCB kept refusing (rate limit or server error)');
}

/* ---------- IBGE SIDRA API (official Brazilian statistics) ---------- */
// path = table/level/variable/classification, without the period: e.g. 't/5932/n1/all/v/6564/c11255/90707'
async function sidra(p) {
  const url = `https://apisidra.ibge.gov.br/values/${p}/p/last%20130`;
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (res.status === 429 || res.status >= 500) { await sleep(2000 * attempt); continue; }
    if (!res.ok) throw new Error(`IBGE HTTP ${res.status}`);
    const rows = await res.json();
    const head = rows[0] || {};
    const dk = Object.keys(head).find((k) => /^D[0-9]N$/.test(k) && /^(Mês|Trimestre|Trimestre Móvel)$/.test(head[k]));
    if (!dk) throw new Error('IBGE: period column not found');
    const ck = dk.replace(/N$/, 'C'), quarterly = head[dk] === 'Trimestre';
    return rows.slice(1).map((r) => {
      const y = r[ck].slice(0, 4), n = Number(r[ck].slice(4));
      return [`${y}-${String(quarterly ? n * 3 - 2 : n).padStart(2, '0')}-01`, Number(r.V)];
    }).filter(([, v]) => Number.isFinite(v)).sort((a, b) => a[0].localeCompare(b[0]));
  }
  throw new Error('IBGE kept refusing (rate limit or server error)');
}

/* ---------- BCB Focus market survey (Olinda Expectativas API, official) ---------- */
// { ipca12: true } → median IPCA expected over the next 12 months (smoothed)
// { indicator: 'Selic', yearOffset: 0|1 } → median for the end of this year / next year (constant horizon)
async function focus(f) {
  const from = yearsAgo(HISTORY_YEARS);
  const base = 'https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/';
  const q = f.ipca12
    ? `ExpectativasMercadoInflacao12Meses?$top=20000&$filter=Indicador eq 'IPCA' and Suavizada eq 'S' and baseCalculo eq 0 and Data ge '${from}'&$format=json&$select=Data,Mediana`
    : `ExpectativasMercadoAnuais?$top=20000&$filter=Indicador eq '${f.indicator}' and baseCalculo eq 0 and Data ge '${from}'&$format=json&$select=Data,DataReferencia,Mediana`;
  const res = await fetch(base + encodeURI(q).replace(/'/g, '%27'), { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`BCB Focus HTTP ${res.status}`);
  const byDate = new Map();
  for (const r of (await res.json()).value || []) {
    if (!f.ipca12 && r.DataReferencia !== String(Number(r.Data.slice(0, 4)) + (f.yearOffset || 0))) continue;
    if (Number.isFinite(r.Mediana)) byDate.set(r.Data, r.Mediana);
  }
  if (!byDate.size) throw new Error('BCB Focus: no data');
  return [...byDate.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

// % change on SGS series (SGS has no unit conversions like FRED):
// 'pch' = vs. previous observation, 'pc1' = vs. the observation one year earlier (same month)
function transform(obs, kind) {
  if (!kind) return obs;
  if (kind === 'ann3') {                       // 3-month change, annualized: ((x / x 3 months earlier)^4 − 1) × 100
    const out = [];
    for (let k = 3; k < obs.length; k++) out.push([obs[k][0], (Math.pow(obs[k][1] / obs[k - 3][1], 4) - 1) * 100]);
    if (!out.length) throw new Error('not enough data for a 3-month annualized rate');
    return out;
  }
  if (kind === 'sum12') {                      // rolling 12-month sum (monthly series)
    const out = [];
    for (let k = 11; k < obs.length; k++) out.push([obs[k][0], obs.slice(k - 11, k + 1).reduce((a, p) => a + p[1], 0)]);
    if (!out.length) throw new Error('not enough data for a 12-month sum');
    return out;
  }
  if (kind === 'acc12') {                      // 12-month compounded rate from monthly % changes
    const out = [];
    for (let k = 11; k < obs.length; k++) out.push([obs[k][0], (obs.slice(k - 11, k + 1).reduce((a, p) => a * (1 + p[1] / 100), 1) - 1) * 100]);
    if (!out.length) throw new Error('not enough data for a 12-month rate');
    return out;
  }
  if (kind === 'diff') {                       // change vs. previous observation (e.g. CAGED job stock → net jobs)
    return obs.slice(1).map(([d, v], k) => [d, v - obs[k][1]]);
  }
  const byDate = new Map(obs);
  const out = [];
  for (let k = 1; k < obs.length; k++) {
    const [d, v] = obs[k];
    let ref = null;
    if (kind === 'pch') ref = obs[k - 1][1];
    if (kind === 'pc1') ref = byDate.get(`${Number(d.slice(0, 4)) - 1}${d.slice(4)}`) ?? null;
    if (ref) out.push([d, (v / ref - 1) * 100]);
  }
  if (!out.length) throw new Error(`no data after ${kind} transform`);
  return out;
}

/* ---------- Banco Central do Brasil: PTAX service (Olinda OData API, no key) ---------- */
// Daily closing ("Fechamento") parity of each currency against the US dollar, in market convention:
// EUR, GBP, AUD as USD per unit (EUR/USD...); JPY, CHF, CAD, SEK... as units per USD (USD/JPY...).
const OLINDA = 'https://olinda.bcb.gov.br/olinda/service/PTAX/version/v1/odata';
const PTAX_TYPE = 'BCB PTAX fixing · daily (~13h Brasília)';
const mmddyyyy = (iso) => { const [y, m, d] = iso.split('-'); return `${m}-${d}-${y}`; };
const ptaxCache = new Map();
function ptax(cur) {
  if (!ptaxCache.has(cur)) ptaxCache.set(cur, ptaxRequest(cur));
  return ptaxCache.get(cur);
}
async function ptaxRequest(cur) {
  const today = new Date().toISOString().slice(0, 10);
  const url = `${OLINDA}/ExchangeRatePeriod(moeda=@moeda,dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)`
    + `?@moeda='${cur}'&@dataInicial='${mmddyyyy(yearsAgo(HISTORY_YEARS))}'&@dataFinalCotacao='${mmddyyyy(today)}'`
    + `&$filter=${encodeURIComponent("tipoBoletim eq 'Fechamento'")}&$select=paridadeVenda,dataHoraCotacao&$format=json`;
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (res.status === 429 || res.status >= 500) { await sleep(2000 * attempt); continue; }
    if (!res.ok) throw new Error(`BCB PTAX HTTP ${res.status}`);
    const rows = (await res.json()).value || [];
    const obs = rows.map((r) => [r.dataHoraCotacao.slice(0, 10), Number(r.paridadeVenda)]).filter(([, v]) => Number.isFinite(v) && v > 0);
    if (!obs.length) throw new Error(`BCB PTAX: no ${cur} data`);
    return obs.sort((a, b) => a[0].localeCompare(b[0]));
  }
  throw new Error('BCB PTAX kept refusing (rate limit or server error)');
}
// US Dollar Index computed with ICE's published DXY formula, from the PTAX parities above.
const DXY_WEIGHTS = { EUR: -0.576, JPY: 0.136, GBP: -0.119, CAD: 0.091, SEK: 0.042, CHF: 0.036 };
async function dxyFromPtax() {
  const curs = Object.keys(DXY_WEIGHTS);
  const maps = (await Promise.all(curs.map(ptax))).map((s) => new Map(s));
  const dates = [...maps[0].keys()].filter((d) => maps.every((m) => m.has(d))).sort();
  return dates.map((d) => [d, 50.14348112 * curs.reduce((p, c, k) => p * Math.pow(maps[k].get(d), DXY_WEIGHTS[c]), 1)]);
}

/* ---------- Tesouro Nacional: Tesouro Direto rates (open data, CSV) ---------- */
const TESOURO_CSV = 'https://www.tesourotransparente.gov.br/ckan/dataset/df56aa42-484a-4a59-8184-7676580c81e3/resource/796d2059-14e9-44e3-80c9-2d9e30b405c1/download/precotaxatesourodireto.csv';
let tesouroRows = null;
async function tesouroTable() {
  if (!tesouroRows) tesouroRows = (async () => {
    let res, lastErr;
    for (let attempt = 1; attempt <= 3 && !res; attempt++) {   // retry network errors (large file, remote server)
      try { res = await fetch(TESOURO_CSV, { headers: { 'User-Agent': 'MUNDO data refresh (open-data client)' } }); }
      catch (e) { lastErr = e; await sleep(3000 * attempt); }
    }
    if (!res) throw lastErr;
    if (!res.ok) throw new Error(`Tesouro HTTP ${res.status}`);
    const text = Buffer.from(await res.arrayBuffer()).toString('latin1');
    const lines = text.split(/\r?\n/).filter(Boolean);
    const head = lines[0].split(';');
    const col = (name) => { const k = head.indexOf(name); if (k < 0) throw new Error(`Tesouro CSV: column "${name}" missing`); return k; };
    const iT = col('Tipo Titulo'), iM = col('Data Vencimento'), iD = col('Data Base'), iR = col('Taxa Compra Manha');
    return lines.slice(1).map((l) => l.split(';')).map((c) => ({
      type: c[iT], maturity: toIso(c[iM]), date: toIso(c[iD]), rate: Number(String(c[iR]).replace(',', '.')),
    })).filter((r) => Number.isFinite(r.rate) && r.rate > 0);
  })();
  return tesouroRows;
}
// For each day, the bond of `type` whose maturity is nearest to `years` from that day.
async function tesouro(type, years) {
  const rows = (await tesouroTable()).filter((r) => r.type === type && r.date >= yearsAgo(HISTORY_YEARS));
  const byDate = new Map();
  for (const r of rows) {
    const t = (Date.parse(r.maturity) - Date.parse(r.date)) / (365.25 * 864e5);
    if (t < 0.25) continue;                                        // skip bonds about to mature
    const best = byDate.get(r.date);
    if (!best || Math.abs(t - years) < Math.abs(best.t - years)) byDate.set(r.date, { ...r, t });
  }
  const pts = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  if (!pts.length) throw new Error(`Tesouro: no "${type}" rates`);
  const last = pts[pts.length - 1];
  return { obs: pts.map((p) => [p.date, p.rate]), bond: `${type}, maturity ${ddmmyyyy(last.maturity)} (${last.t.toFixed(1)}y)` };
}

// Readable network error: Node's fetch hides the real reason in e.cause
const why = (e) => `${e.message || e}${e.cause ? ` (${e.cause.code || e.cause.message || e.cause})` : ''}`;
const round = (v) => Math.round(v * 10000) / 10000;

function pack(obs, freq, scale = 1) {
  const from = yearsAgo(HISTORY_YEARS);
  const hist = obs.filter(([d]) => d >= from).map(([d, v]) => [d, round(v * scale)]);
  if (!hist.length) throw new Error('no observations');
  const [date, value] = hist[hist.length - 1];
  const prev = hist[hist.length - 2] || [null, null];
  return { value, previous: prev[1], date, prevDate: prev[0], period: periodLabel(date, freq), history: hist };
}

/* ---------- Jobs for one section ---------- */
function jobsFor(sec, out) {
  const jobs = [];
  for (const g of sec.groups) for (const mt of g.metrics) {
    if (mt.dxy) {
      jobs.push([mt.id, async () => {
        out.series[mt.id] = { ...pack(await dxyFromPtax(), mt.freq), origin: 'Computed from Banco Central do Brasil PTAX rates (ICE DXY formula)', dataType: PTAX_TYPE, series: 'BCB PTAX · EUR JPY GBP CAD SEK CHF', fredLink: false };
      }]);
      continue;
    }
    if (mt.ptax) {
      jobs.push([mt.id, async () => {
        try {
          out.series[mt.id] = { ...pack(await ptax(mt.ptax), mt.freq), origin: 'Banco Central do Brasil (PTAX)', dataType: PTAX_TYPE, series: `BCB PTAX · ${mt.ptax}`, fredLink: false };
        } catch (e) {
          if (!mt.fred) throw e;                                     // fall back to FRED (weekly) if PTAX is unavailable
          out.series[mt.id] = { ...pack(await observations(mt.fred.id), mt.freq), origin: `FRED (fallback: ${why(e)})` };
        }
      }]);
      continue;
    }
    if (mt.ism) {
      jobs.push([mt.id, async () => {
        const { merged, live } = await ismData();
        if (!merged[mt.ism].length) throw new Error('ISM: no data (site not reachable and no data-src/ism.json)');
        out.series[mt.id] = { ...pack(merged[mt.ism], mt.freq), origin: `ISM Report On Business® press release${live ? '' : ' (saved copy)'}`,
          dataType: 'Headline PMI as first published', series: `ISM ${mt.ism} PMI®`, fredLink: false };
      }]);
      continue;
    }
    if (mt.sidra) {
      jobs.push([mt.id, async () => { out.series[mt.id] = { ...pack(transform(await sidra(mt.sidra.path), mt.sidra.transform), mt.freq, mt.sidra.scale), origin: 'IBGE (SIDRA API)', fredLink: false }; }]);
      continue;
    }
    if (mt.focus) {
      jobs.push([mt.id, async () => { out.series[mt.id] = { ...pack(await focus(mt.focus), mt.freq), origin: 'Banco Central do Brasil (Focus survey)', fredLink: false }; }]);
      continue;
    }
    if (mt.bcb) {
      jobs.push([mt.id, async () => { out.series[mt.id] = { ...pack(transform(await bcb(mt.bcb.code), mt.bcb.transform), mt.freq, mt.bcb.scale), origin: 'Banco Central do Brasil (SGS)' }; }]);
      continue;
    }
    if (mt.tesouro) {
      jobs.push([mt.id, async () => {
        // The Tesouro site is not reachable from GitHub's servers. There (TESOURO_FROM_FILE=1) the
        // snapshot committed by the PC refresh is used: data-src/tesouro.json, same official data.
        if (!process.env.TESOURO_FROM_FILE) {
          try { out.series[mt.id] = await tesouroSeries(mt); return; }
          catch (e) { if (!fs.existsSync(TESOURO_SNAPSHOT)) throw e; }
        }
        const snap = JSON.parse(fs.readFileSync(TESOURO_SNAPSHOT, 'utf8'));
        if (!snap.series || !snap.series[mt.id]) throw new Error('Tesouro: site not reachable and no snapshot in data-src/tesouro.json');
        out.series[mt.id] = snap.series[mt.id];
      }]);
      continue;
    }
    if (!mt.fred) continue;
    if (mt.fred.range) {
      // Fed Funds target range: two series. "Previous" = the range before the last change.
      jobs.push([mt.id, async () => {
        const [lo, hi] = await Promise.all(mt.fred.range.map((id) => observations(id, 'lin')));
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
      jobs.push([mt.id, async () => { out.series[mt.id] = pack(transform(await observations(mt.fred.id, mt.fred.units), mt.fred.transform), mt.freq, mt.fred.scale); }]);
    }
  }
  for (const [key, s] of Object.entries(sec.extraSeries || {})) {
    jobs.push([key, async () => { out.extra[key] = pack(await observations(s.id, s.units), s.freq); }]);
  }
  return jobs;
}

/* ---------- ISM PMI (ISM's own press releases, distributed via PR Newswire) ---------- */
// ISM licenses its data and it is not on any API. For personal use, the headline value is read from
// ISM's release titles ("Manufacturing PMI® at 55.5%; October 2026 ISM® Manufacturing PMI® Report").
// The listing only reaches back ~16 months, so values are kept in data-src/ism.json (committed),
// which grows with every run on the PC and is the fallback when the site is not reachable.
const ISM_SNAPSHOT = path.join(root, 'data-src/ism.json');
const ISM_LIST = 'https://www.prnewswire.com/news/institute-for-supply-management/';
const MONTH_NAMES = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const readIsmSnapshot = () => { try { return JSON.parse(fs.readFileSync(ISM_SNAPSHOT, 'utf8')); } catch { return { series: {} }; } };
async function ismScrape() {
  const found = { Manufacturing: new Map(), Services: new Map() };
  const re = /(Manufacturing|Services) PMI(?:®|&reg;|&#174;)? at (\d{2}(?:\.\d)?)%;\s*([A-Za-z]+) (\d{4})/g;
  for (let page = 1; page <= 3; page++) {
    const res = await fetch(`${ISM_LIST}?page=${page}&pagesize=25`, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36' } });
    if (!res.ok) throw new Error(`PR Newswire HTTP ${res.status}`);
    const html = await res.text();
    let n = 0;
    for (const m of html.matchAll(re)) {
      const mi = MONTH_NAMES.indexOf(m[3].toLowerCase()), v = Number(m[2]);
      if (mi < 0 || !(v >= 25 && v <= 75)) continue;                  // sanity: real PMI readings sit well inside this
      found[m[1]].set(`${m[4]}-${String(mi + 1).padStart(2, '0')}-01`, v); n++;
    }
    if (!n) break;                                                     // past the end of the listing
  }
  if (!found.Manufacturing.size) throw new Error('ISM: no PMI headlines found (page layout changed?)');
  return found;
}
let ismCache = null;
// Merge scraped readings into the saved history (newer publication wins) and return { Manufacturing: obs[], ... }.
async function ismData() {
  if (!ismCache) ismCache = (async () => {
    const snap = readIsmSnapshot();
    const merged = {};
    let scraped = null, err = null;
    try { scraped = await ismScrape(); } catch (e) { err = e; }
    for (const kind of ['Manufacturing', 'Services']) {
      const m = new Map(snap.series[kind] || []);
      if (scraped) for (const [d, v] of scraped[kind]) m.set(d, v);
      merged[kind] = [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    }
    if (scraped) {
      fs.mkdirSync(path.dirname(ISM_SNAPSHOT), { recursive: true });
      fs.writeFileSync(ISM_SNAPSHOT, JSON.stringify({ source: 'ISM Report On Business® press releases (PR Newswire)', series: merged }).replace(/\],\[/g, '],\n[') + '\n');
    } else console.warn(`  ! ISM site not reachable (${why(err)}): using data-src/ism.json`);
    return { merged, live: !!scraped };
  })();
  return ismCache;
}

/* ---------- Tesouro snapshot (written on the PC, read by GitHub) ---------- */
const TESOURO_SNAPSHOT = path.join(root, 'data-src/tesouro.json');
async function tesouroSeries(mt) {
  const { obs, bond } = await tesouro(mt.tesouro.type, mt.tesouro.years);
  return { ...pack(obs, mt.freq), bond, origin: 'Tesouro Nacional (Tesouro Direto)' };
}

// `node scripts/fetch-fred.mjs --tesouro-only`: refresh data-src/tesouro.json and stop.
if (process.argv.includes('--tesouro-only')) {
  const series = {};
  for (const sec of sections) for (const g of sec.groups) for (const mt of g.metrics) {
    if (mt.tesouro) series[mt.id] = await tesouroSeries(mt);
  }
  const snap = { generatedAt: new Date().toISOString(), source: 'Tesouro Nacional open data (Tesouro Direto rates)', series };
  fs.mkdirSync(path.dirname(TESOURO_SNAPSHOT), { recursive: true });
  // one observation per line keeps git history small (only new days change)
  fs.writeFileSync(TESOURO_SNAPSHOT, JSON.stringify(snap).replace(/\],\[/g, '],\n[') + '\n');
  for (const [id, s] of Object.entries(series)) console.log(`  ${id.padEnd(10)} ${String(s.value).padStart(8)}   ${s.period}   ${s.bond}`);
  console.log(`✓ Tesouro snapshot → data-src/tesouro.json`);
  // Same PC run also refreshes the ISM history (data-src/ism.json); optional, never fails the Tesouro refresh.
  try { const { merged, live } = await ismData(); const last = merged.Manufacturing.at(-1); console.log(`${live ? '✓' : '!'} ISM history → data-src/ism.json (latest ${last ? last.join(' = ') : 'none'})`); }
  catch (e) { console.log(`! ISM refresh skipped: ${why(e)}`); }
  process.exit(0);
}

/* ---------- Release calendar (FRED: official upcoming release dates) ---------- */
async function fredGet(pathAndQuery) {
  const res = await fetch(`https://api.stlouisfed.org/fred/${pathAndQuery}&api_key=${KEY}&file_type=json`);
  if (!res.ok) throw new Error(`FRED HTTP ${res.status}`);
  return res.json();
}
async function releaseCalendar(sec) {
  const today = new Date().toISOString().slice(0, 10);
  const byRelease = new Map();                  // release id → { name, next[] }
  const out = {};
  for (const g of sec.groups) for (const mt of g.metrics) {
    const sid = mt.fred && (mt.fred.id || (mt.fred.range && mt.fred.range[1]));
    if (!sid) continue;
    try {
      const r = (await fredGet(`series/release?series_id=${encodeURIComponent(sid)}`)).releases?.[0];
      if (!r) continue;
      if (!byRelease.has(r.id)) {
        const d = await fredGet(`release/dates?release_id=${r.id}&realtime_start=${today}&include_release_dates_with_no_data=true&sort_order=asc&limit=8`);
        const next = (d.release_dates || []).map((x) => x.date).filter((x) => x >= today);
        const span = next.length >= 4 ? (Date.parse(next[3]) - Date.parse(next[0])) / 864e5 : 99;
        byRelease.set(r.id, { name: r.name, next, daily: span <= 6 });
      }
      const rel = byRelease.get(r.id);
      out[mt.id] = { releaseId: r.id, release: rel.name, next: rel.next, daily: rel.daily };
    } catch (e) { /* calendar is optional: skip on error */ }
  }
  return out;
}

/* ---------- FOMC meetings (Federal Reserve Board's official calendar feed) ---------- */
// federalreserve.gov/json/calendar.json lists every FOMC decision day (type "FOMC", title "FOMC Meeting")
// and minutes release. Dates are the Fed's own; nothing is assumed about future meetings.
async function fomcCalendar() {
  const res = await fetch('https://www.federalreserve.gov/json/calendar.json', { headers: { 'User-Agent': 'Mozilla/5.0 (MUNDO dashboard)' } });
  if (!res.ok) throw new Error(`Fed calendar HTTP ${res.status}`);
  const events = JSON.parse((await res.text()).replace(/^﻿/, '')).events || [];
  const clean = (s) => String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#10;/g, ' ')
    .replace(/&amp;/g, '&').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const pick = (re) => events
    .filter((e) => e.type === 'FOMC' && re.test(e.title || '') && /^\d{4}-\d{2}$/.test(e.month || '') && /\d/.test(e.days || ''))
    .map((e) => ({ date: `${e.month}-${String(e.days.match(/\d+/g).pop()).padStart(2, '0')}`, note: clean(e.description), time: e.time || '' }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const decisions = pick(/FOMC Meeting/i), minutes = pick(/FOMC Minutes/i);
  if (!decisions.length) throw new Error('no FOMC meetings in Fed calendar');
  const today = new Date().toISOString().slice(0, 10);
  return {
    source: 'Federal Reserve Board calendar',
    last: decisions.filter((d) => d.date < today).pop() || null,
    next: decisions.filter((d) => d.date >= today),
    minutes: minutes.filter((d) => d.date >= today),
  };
}

/* ---------- Previously published data (fallback when a source fails) ---------- */
// PREVIOUS_DATA_URL = the live site (set in GitHub Actions). Locally, the existing data files are used.
async function previousData(secId) {
  try {
    let code;
    if (process.env.PREVIOUS_DATA_URL) {
      const res = await fetch(`${process.env.PREVIOUS_DATA_URL.replace(/\/$/, '')}/data/${secId}.js`);
      if (!res.ok) return null;
      code = await res.text();
    } else {
      const f = path.join(root, `data/${secId}.js`);
      if (!fs.existsSync(f)) return null;
      code = fs.readFileSync(f, 'utf8');
    }
    const c = {}; c.window = c; vm.createContext(c); vm.runInContext(code, c);
    return (c.MUNDO_DATA && c.MUNDO_DATA[secId]) || null;
  } catch { return null; }
}

/* ---------- Run ---------- */
let anyFailed = false;
for (const sec of sections) {
  const out = { generatedAt: new Date().toISOString(), source: sec.id === 'assets' ? 'FRED · Banco Central do Brasil · Tesouro Nacional' : 'FRED, Federal Reserve Bank of St. Louis', series: {}, extra: {}, errors: [] };
  const jobs = jobsFor(sec, out);
  let ok = 0;
  // Small concurrency pool: well under FRED's 120 requests/minute
  async function worker() {
    while (jobs.length) {
      const [name, job] = jobs.shift();
      try { await job(); ok++; } catch (e) { out.errors.push(`${name}: ${why(e)}`); }
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
  // Calculated series (from series fetched above): ex-ante real rate = (1 + nominal) / (1 + expected inflation) − 1
  for (const g of sec.groups) for (const mt of g.metrics) {
    if (!mt.calc) continue;
    const nom = out.series[mt.calc.nominal], exp = out.series[mt.calc.expected];
    if (!nom || !exp) { out.errors.push(`${mt.id}: inputs missing`); continue; }
    const n = nom.history; let k = 0;
    const obs = [];
    for (const [d, e] of exp.history) {
      while (k + 1 < n.length && n[k + 1][0] <= d) k++;
      if (n[k][0] <= d) obs.push([d, ((1 + n[k][1] / 100) / (1 + e / 100) - 1) * 100]);
    }
    try { out.series[mt.id] = { ...pack(obs, mt.freq), origin: mt.calc.origin, fredLink: false }; ok++; } catch (e) { out.errors.push(`${mt.id}: ${why(e)}`); }
  }
  if (sec.calendar) {
    try { out.calendar = await releaseCalendar(sec); } catch (e) { out.errors.push(`calendar: ${why(e)}`); }
  }
  if (sec.fomc) {
    try { out.fomc = await fomcCalendar(); }
    catch (e) { out.errors.push(`fomc: ${why(e)}`); const p = await previousData(sec.id); if (p && p.fomc) out.fomc = p.fomc; }
  }

  // A series that failed today keeps its last published data (with its own, older date) and is flagged.
  const prev = out.errors.length ? await previousData(sec.id) : null;
  if (prev) {
    for (const err of out.errors) {
      const id = err.split(':')[0];
      if (!out.series[id] && prev.series && prev.series[id]) {
        out.series[id] = { ...prev.series[id], stale: true };
        console.log(`  ↺ ${id}: source failed, kept last published data (as of ${prev.series[id].date})`);
      }
    }
  }

  const file = `data/${sec.id}.js`;
  // Nothing downloaded (bad key, FRED down): keep the existing file so the site shows the last good data.
  if (ok === 0) {
    console.error(`✗ ${sec.id}: no series downloaded. Keeping the existing ${file}.`);
    out.errors.forEach((e) => console.error('  ✗ ' + e));
    anyFailed = true;
    continue;
  }
  fs.mkdirSync(path.join(root, 'data'), { recursive: true });
  fs.writeFileSync(path.join(root, file),
    `/* Generated by scripts/fetch-fred.mjs. Do not edit by hand. */\n`
    + `window.MUNDO_DATA = window.MUNDO_DATA || {};\nwindow.MUNDO_DATA[${JSON.stringify(sec.id)}] = ${JSON.stringify(out)};\n`);

  console.log(`\n✓ ${sec.id}: ${ok} series downloaded${out.errors.length ? `, ✗ ${out.errors.length} failed` : ''} → ${file}`);
  out.errors.forEach((e) => console.log('  ✗ ' + e));
  for (const [id, s] of Object.entries(out.series)) console.log(`  ${id.padEnd(10)} ${String(s.display ?? s.value).padStart(12)}   ${s.period}`);
}
// Partial failures are listed above and shown in the app (top-right pill tooltip),
// but don't block publishing the series that did download.
if (anyFailed) process.exitCode = 1;
