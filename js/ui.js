/* ============================================================
   UI components: pure functions that return HTML strings.
   ============================================================ */
window.MUNDO = window.MUNDO || {};

MUNDO.ui = (function () {
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const ND = '<span class="nd">—</span>';
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const fmt = (v, d = 2) => {
    const r = Number(v.toFixed(d)) || 0; // `|| 0` turns -0 into 0 (avoids showing "-0.0")
    return r.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  };
  const num = (v, d = 2) => isNum(v) ? fmt(v, d) : ND;
  const txt = (v) => v == null || v === '' ? ND : esc(v);
  const dp = (mt) => (mt.dp == null ? 2 : mt.dp);
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const shortDate = (iso) => { if (!iso) return ''; const [y, m, d] = iso.split('-').map(Number); return `${MONTHS[m - 1]} ${d}, ${y}`; };
  const monthYear = (iso) => { const [y, m] = iso.split('-').map(Number); return `${MONTHS[m - 1]} '${String(y).slice(2)}`; };

  // Value shown for a metric (some, like the Fed Funds range, have a text display)
  const val = (mt) => mt.display ? esc(mt.display) : num(mt.value, dp(mt));
  const prevVal = (mt) => mt.prevDisplay ? esc(mt.prevDisplay) : num(mt.previous, dp(mt));

  // Economy indicators carry mt.good ('up' | 'down' | 'target' | 'neutral'), set in economy-layout.js.
  // tone() says whether a move from `from` to `to` is good or bad for the economy.
  function tone(mt, from, to) {
    if (!isNum(from) || !isNum(to) || from === to) return 'flat';
    if (mt.good === 'up') return to > from ? 'good' : 'bad';
    if (mt.good === 'down') return to < from ? 'good' : 'bad';
    if (mt.good === 'target') {
      const a = Math.abs(from - mt.target), b = Math.abs(to - mt.target);
      return b < a ? 'good' : b > a ? 'bad' : 'flat';
    }
    return 'neu';
  }

  function change(mt) {
    if (!isNum(mt.value) || !isNum(mt.previous)) return ND;
    if (mt.kind) return perfCell(chgByKind(mt.kind, mt.value, mt.previous), unitByKind(mt.kind));
    const d = mt.value - mt.previous;
    const p = Math.max(dp(mt), /%|pp/.test(mt.unit || '') ? 2 : dp(mt));
    const r = Number(d.toFixed(p));
    const cls = mt.good ? (r === 0 ? 'flat' : tone(mt, mt.previous, mt.value)) : (r > 0 ? 'up' : r < 0 ? 'down' : 'flat');
    return `<span class="${cls}">${r > 0 ? '+' : ''}${fmt(r, p)}</span>`;
  }

  /* ---------- Market performance (Section 04) ---------- */
  // price → % change · yield → change in bp (value in %) · spread → change in bp (value in bp)
  const chgByKind = (kind, v, ref) => kind === 'price' ? (v / ref - 1) * 100 : kind === 'yield' ? (v - ref) * 100 : v - ref;
  const unitByKind = (kind) => (kind === 'price' ? '%' : 'bp');
  const fmtChg = (x, unit) => isNum(x) ? `${x > 0 ? '+' : ''}${fmt(x, unit === '%' ? 2 : (Math.abs(x) < 10 ? 1 : 0))}${unit === '%' ? '%' : ' bp'}` : '—';
  const dirCls = (x) => (!isNum(x) ? 'flat' : x > 0 ? 'up' : x < 0 ? 'down' : 'flat');
  const perfCell = (x, unit) => isNum(x) ? `<span class="${dirCls(x)}">${fmtChg(x, unit)}</span>` : ND;
  const isMonthly = (mt) => mt.freq === 'Monthly' || mt.freq === 'Quarterly';
  const minusDays = (iso, days) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - days); return d.toISOString().slice(0, 10); };

  // 1D / 1W / 1M / YTD / 1Y changes from the stored history, plus an unusual-move check:
  // z = today's change ÷ typical (root-mean-square) daily change over the past year.
  function perf(mt) {
    const D = mt.historyDates, V = mt.history, n = V ? V.length : 0;
    if (n < 2) return null;
    const lastD = D[n - 1], last = V[n - 1], monthly = isMonthly(mt);
    const at = (iso) => { for (let k = n - 1; k >= 0; k--) if (D[k] <= iso) return V[k]; return null; };
    const ch = (ref) => (ref == null ? null : chgByKind(mt.kind, last, ref));
    const out = {
      unit: unitByKind(mt.kind),
      d1: monthly ? null : ch(V[n - 2]),
      w1: monthly ? null : ch(at(minusDays(lastD, 7))),
      m1: monthly ? ch(V[n - 2]) : ch(at(minusDays(lastD, 30))),
      ytd: ch(at(`${Number(lastD.slice(0, 4)) - 1}-12-31`)),
      y1: ch(at(minusDays(lastD, 365))),
      z: null,
    };
    if (!monthly && n > 60) {
      const xs = [];
      for (let k = Math.max(1, n - 253); k < n - 1; k++) xs.push(chgByKind(mt.kind, V[k], V[k - 1]));
      const rms = Math.sqrt(xs.reduce((a, x) => a + x * x, 0) / xs.length);
      if (rms > 0 && isNum(out.d1)) out.z = out.d1 / rms;
    }
    return out;
  }
  // Headline move for cards: 1D for daily data, 1M for monthly data
  const headline = (mt) => !mt.perf ? null : isMonthly(mt) ? { x: mt.perf.m1, lbl: '1M' } : { x: mt.perf.d1, lbl: '1D' };

  /* ---------- Sparkline ---------- */
  // mt (optional): color by tone (good / bad for the economy) instead of up / down
  function spark(history, w = 84, h = 22, mt = null) {
    if (Array.isArray(history) && history.length > 1) {
      const ys = history.map(Number), min = Math.min(...ys), max = Math.max(...ys), r = max - min || 1;
      const pts = ys.map((y, i) => `${((i / (ys.length - 1)) * w).toFixed(1)},${(h - 2 - ((y - min) / r) * (h - 4)).toFixed(1)}`).join(' ');
      let cls = ys[ys.length - 1] >= ys[0] ? 'line-up' : 'line-down';
      if (mt && mt.good) { const t = tone(mt, ys[0], ys[ys.length - 1]); cls = t === 'good' ? 'line-up' : t === 'bad' ? 'line-down' : 'line-neu'; }
      return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><polyline points="${pts}" class="${cls}"/></svg>`;
    }
    return `<svg class="spark spark-empty" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-label="No history"><line x1="0" y1="${h / 2}" x2="${w}" y2="${h / 2}"/></svg>`;
  }

  /* ---------- Line chart (drawer) ---------- */
  function niceTicks(min, max, n = 4) {
    const span = max - min || 1, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => span / s <= n) || 10 * mag;
    const out = []; for (let v = Math.floor(min / step) * step; v <= max + step * 0.001; v += step) out.push(Number(v.toFixed(10)));
    return out;
  }

  /* ---------- Time ranges ---------- */
  const RANGES = [['3M', 91], ['6M', 182], ['1Y', 365], ['2Y', 730], ['5Y', 1826], ['10Y', 3652]];
  const DEFAULT_RANGE = '1Y';
  const toT = (iso) => Date.parse(iso + 'T00:00:00Z');

  // Slice a metric's history to the last N days (always at least 2 points)
  function sliceDays(mt, days) {
    const D = mt.historyDates, n = D.length;
    const cutoff = toT(D[n - 1]) - days * 864e5;
    let i = D.findIndex((d) => toT(d) >= cutoff);
    if (i < 0) i = 0;
    i = Math.min(i, n - 2);
    return { dates: D.slice(i), vals: mt.history.slice(i) };
  }
  // Table sparkline window by frequency (enough points to show a shape)
  const SPARK_DAYS = { Daily: 365, 'FOMC mtg': 365, Weekly: 730, Monthly: 1096, Quarterly: 1826 };
  const SPARK_LABEL = { Daily: 'Last 1 year', 'FOMC mtg': 'Last 1 year', Weekly: 'Last 2 years', Monthly: 'Last 3 years', Quarterly: 'Last 5 years' };
  const sliceRange = (mt, key) => sliceDays(mt, (RANGES.find((r) => r[0] === key) || RANGES[2])[1]);

  // Calendar ticks: month starts, stepping 1/2/3/6 months or 1/2 years so there are ≤ 6 labels
  function timeTicks(t0, t1) {
    const months = (t1 - t0) / (30.44 * 864e5);
    const step = [1, 2, 3, 6, 12, 24].find((s) => months / s <= 6) || 24;
    const out = [];
    const s = new Date(t0);
    let y = s.getUTCFullYear(), m = s.getUTCMonth() + 1;
    for (let t = Date.UTC(y, m, 1); t <= t1; t = Date.UTC(y, ++m, 1)) {
      const d = new Date(t), mm = d.getUTCMonth(), yy = d.getUTCFullYear();
      const keep = step >= 12 ? (mm === 0 && yy % (step / 12) === 0) : (mm % step === 0);
      if (keep) out.push({ t, label: step >= 12 ? String(yy) : (mm === 0 || step >= 3 ? `${MONTHS[mm]} '${String(yy).slice(2)}` : MONTHS[mm]) });
    }
    return out;
  }

  // Line chart with a real time axis. Returns { svg, geom } — geom is used for hover.
  function lineChart(vals, dates, { ref = null, d = 2 } = {}) {
    const W = 400, H = 190, L = 40, R = 12, T = 10, B = 24;
    let lo = Math.min(...vals), hi = Math.max(...vals);
    if (ref != null) { lo = Math.min(lo, ref); hi = Math.max(hi, ref); }
    const pad = (hi - lo) * 0.08 || 1; lo -= pad; hi += pad;
    const ticks = niceTicks(lo, hi);
    lo = Math.min(lo, ticks[0]); hi = Math.max(hi, ticks[ticks.length - 1]);
    const t0 = toT(dates[0]), t1 = toT(dates[dates.length - 1]);
    const x = (t) => L + ((t - t0) / ((t1 - t0) || 1)) * (W - L - R);
    const y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
    const tickDp = ticks.some((t) => !Number.isInteger(t)) ? Math.min(2, Math.max(1, d)) : 0;
    const yGrid = ticks.map((t) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/><text class="tick" x="${L - 6}" y="${y(t) + 3}" text-anchor="end">${fmt(t, tickDp)}</text>`).join('');
    const xGrid = timeTicks(t0, t1).map(({ t, label }) => {
      const xx = x(t);
      return `<line class="grid grid-v" x1="${xx}" x2="${xx}" y1="${T}" y2="${H - B}"/><line class="xtick" x1="${xx}" x2="${xx}" y1="${H - B}" y2="${H - B + 3}"/>`
        + (xx > L + 12 && xx < W - R - 12 ? `<text class="tick" x="${xx}" y="${H - 8}" text-anchor="middle">${label}</text>` : '');
    }).join('');
    const pts = vals.map((v, i) => [x(toT(dates[i])), y(v)]);
    const refLine = ref != null ? `<line class="ref" x1="${L}" x2="${W - R}" y1="${y(ref)}" y2="${y(ref)}"/><text class="ref-label" x="${W - R}" y="${y(ref) - 4}" text-anchor="end">${fmt(ref, ref % 1 ? 1 : 0)}</text>` : '';
    const n = pts.length - 1;
    const svg = `
      <svg class="chart chart-hover" viewBox="0 0 ${W} ${H}">
        ${yGrid}${xGrid}${refLine}
        <line class="axis" x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}"/>
        <polyline class="line" points="${pts.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' ')}"/>
        <circle class="last" cx="${pts[n][0]}" cy="${pts[n][1]}" r="3"/>
        <g class="hov" style="display:none"><line class="hov-line" y1="${T}" y2="${H - B}"/><circle class="hov-dot" r="3.5"/></g>
        <rect class="hov-area" x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}"/>
      </svg>`;
    return { svg, geom: { W, H, pts, dates, vals, d } };
  }

  // Chart + period toggle + period stats for the detail drawer
  function drawerChart(mt, key) {
    if (!(Array.isArray(mt.history) && mt.history.length > 1)) {
      return { html: `<div class="chart-frame tall"><div class="chart-empty">No history loaded</div></div>`, geom: null };
    }
    const { dates, vals } = sliceRange(mt, key);
    const { svg, geom } = lineChart(vals, dates, { ref: mt.ref, d: dp(mt) });
    const lo = Math.min(...vals), hi = Math.max(...vals), chg = vals[vals.length - 1] - vals[0];
    const p = Math.max(dp(mt), /%|pp/.test(mt.unit || '') ? 2 : dp(mt));
    const chgTxt = `<span class="${chg > 0 ? 'up' : chg < 0 ? 'down' : 'flat'}">${chg > 0 ? '+' : ''}${fmt(chg, p)}</span>`;
    const toggle = RANGES.map(([k]) => `<button class="rng-btn${k === key ? ' on' : ''}" data-range="${k}">${k}</button>`).join('');
    return {
      geom,
      html: `
        <div class="rng">${toggle}</div>
        <div class="chart-frame tall">${svg}<div class="hov-tip" hidden></div></div>
        <div class="range">
          <span>Chg <b>${chgTxt}</b></span><span>Low <b>${fmt(lo, dp(mt))}</b></span><span>High <b>${fmt(hi, dp(mt))}</b></span>
          <span class="muted">${shortDate(dates[0])} → ${shortDate(dates[dates.length - 1])} · ${vals.length} obs</span>
        </div>`,
    };
  }

  const statusBadge = (s) => s === 'active'
    ? '<span class="badge badge-blue">ACTIVE</span>'
    : '<span class="badge">PLANNED</span>';

  const noData = '<span class="tag-nd">NO DATA</span>';

  /* ---------- Section header ---------- */
  function sectionHeader(sec) {
    if (sec.parent === 'economy') {
      const regs = MUNDO.economyRegions || [];
      return `
      <div class="sec-head">
        <div class="sec-title">
          <span class="sec-num">01</span>
          <h1>Economy</h1>
          ${statusBadge(sec.status)}
        </div>
        <div class="econ-toggle"><div class="seg seg-lg">${regs.map((r) => `<button class="seg-btn${r === sec ? ' on' : ''}" data-econ="${r.id}">${esc(r.region)}</button>`).join('')}</div></div>
      </div>`;
    }
    return `
      <div class="sec-head">
        <div class="sec-title">
          <span class="sec-num">${sec.num}</span>
          <h1>${esc(sec.title)}</h1>
          ${statusBadge(sec.status)}
        </div>
      </div>`;
  }

  /* ---------- KPI strip ---------- */
  function kpiTile(mt) {
      return `
        <button class="kpi" data-metric="${esc(mt.id)}">
          <div class="kpi-label">${esc(mt.short || mt.name)}</div>
          <div class="kpi-value${mt.display ? ' kpi-range' : ''}">${val(mt)}</div>
          <div class="kpi-foot"><span>${change(mt)}</span><span class="muted">${txt(mt.period)}</span></div>
          <div class="kpi-unit">${esc(mt.unit || '')}</div>
        </button>`;
  }
  function kpiStrip(summary, lookup, secId) {
    if (typeof summary[0] === 'string') return `<div class="kpis">${summary.map((id) => lookup[id] ? kpiTile(lookup[id]) : '').join('')}</div>`;
    const themes = summary.map((t, k) => {
      const mts = t.ids.map((id) => lookup[id]).filter(Boolean);
      const more = (t.more || []).map((id) => lookup[id]).filter(Boolean);
      const id = secId && t.id ? ` id="g-${esc(secId)}-${esc(t.id)}"` : '';
      return `
        <div class="ktheme" style="--n:${mts.length}" data-n="${mts.length}"${id}>
          <div class="ktheme-h"><b>${k + 1}</b>${esc(t.title)}${more.length ? `<button class="kmore-btn" data-kmore>+${more.length} more ▾</button>` : ''}${t.q ? `<span class="ktheme-q">${esc(t.q)}</span>` : ''}</div>
          <div class="ktiles">${mts.map(kpiTile).join('')}</div>
          ${more.length ? `<div class="ktiles kmore-tiles">${more.map(kpiTile).join('')}</div>` : ''}
        </div>`;
    }).join('');
    const legend = summary.some((t) => t.ids.some((id) => lookup[id] && lookup[id].good))
      ? `<div class="tone-legend"><span><i class="good">●</i> good</span><span><i class="bad">●</i> bad</span><span><i class="neu">●</i> neutral (rates, yields, FX, holdings)</span><span class="muted">vs. previous reading</span></div>` : '';
    return `<div class="kthemes">${themes}</div>${legend}`;
  }

  /* ---------- Metric table panel ---------- */
  function metricRow(mt, isMore = false) {
    const sub = [mt.source, mt.series].filter(Boolean).map(esc).join(' · ');
    return `
      <tr data-metric="${esc(mt.id)}"${isMore ? ' class="more-row"' : ''}>
        <td class="c-name"><div class="m-name">${esc(mt.name)}</div>${sub ? `<div class="m-sub">${sub}</div>` : ''}</td>
        <td class="c-num c-val">${val(mt)}</td>
        <td class="c-num c-prev">${prevVal(mt)}</td>
        <td class="c-num">${change(mt)}</td>
        <td class="c-trend" title="${SPARK_LABEL[mt.freq] || ''}">${spark(mt.history ? sliceDays(mt, SPARK_DAYS[mt.freq] || 365).vals : null, 84, 22, mt)}</td>
        <td class="c-unit">${txt(mt.unit)}</td>
        <td class="c-bench">${txt(mt.benchmark)}</td>
        <td class="c-period">${txt(mt.period)}</td>
        <td class="c-freq">${txt(mt.freq)}</td>
      </tr>`;
  }

  function panel(sec, g, body, meta, question) {
    return `
      <section class="panel" id="g-${sec.id}-${g.id}">
        <header class="panel-head">
          <h2>${esc(g.title)}${question ? `<span class="panel-q">${esc(question)}</span>` : ''}</h2>
          <span class="panel-meta">${meta || ''}</span>
        </header>
        <div class="panel-body">${body}</div>
      </section>`;
  }

  function metricTable(sec, g) {
    const live = g.metrics.filter((mt) => mt.value != null).length;
    const hasCore = g.metrics.some((mt) => mt.core);
    const extra = hasCore ? g.metrics.filter((mt) => !mt.core).length : 0;
    const body = `
      <div class="hscroll"><table class="mt">
        <thead><tr>
          <th class="c-name">Metric</th><th class="c-num">Latest</th><th class="c-num c-prev">Prev</th>
          <th class="c-num">Chg</th><th class="c-trend">Trend</th><th class="c-unit">Unit</th><th class="c-bench">Benchmark</th>
          <th class="c-period">Period</th><th class="c-freq">Freq</th>
        </tr></thead>
        <tbody>${g.metrics.map((mt) => metricRow(mt, hasCore && !mt.core)).join('')}</tbody>
      </table></div>
      ${extra ? `<button class="more-btn" data-more>Show ${extra} more indicator${extra > 1 ? 's' : ''} ▾</button>` : ''}`;
    return panel(sec, g, body, `${live}/${g.metrics.length} live`, g.question);
  }

  function topicsPanel(sec, g) {
    const body = `<ul class="topics">${g.metrics.map((mt) => `
      <li data-metric="${esc(mt.id)}">
        <span class="dot dot-grey"></span><span class="t-name">${esc(mt.name)}</span>
        <span class="t-status">Risk level ${ND}</span><span class="t-upd">Last note ${ND}</span>
      </li>`).join('')}</ul>`;
    return panel(sec, g, body, `${g.metrics.length} topics`);
  }

  function matrixPanel(sec, g) {
    const cols = sec.matrixColumns || [];
    const body = `
      <div class="hscroll"><table class="mt mx">
        <thead><tr><th class="c-name">Theme</th>${cols.map((c) => `<th class="c-num">${esc(c)}</th>`).join('')}</tr></thead>
        <tbody>${g.metrics.map((mt) => `
          <tr data-metric="${esc(mt.id)}">
            <td class="c-name"><div class="m-name">${esc(mt.name)}</div></td>
            ${cols.map(() => `<td class="c-num">${ND}</td>`).join('')}
          </tr>`).join('')}</tbody>
      </table></div>`;
    return panel(sec, g, body, `${g.metrics.length} × ${cols.length}`);
  }

  /* ---------- US extras ---------- */
  // Value of a series on or before a target date
  function asOf(dates, vals, target) {
    if (!dates) return null;
    for (let i = dates.length - 1; i >= 0; i--) if (dates[i] <= target) return vals[i];
    return null;
  }
  const shift = (iso, days) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - days); return d.toISOString().slice(0, 10); };

  function yieldCurvePanel(lookup) {
    const extra = (MUNDO.data && MUNDO.data.extra) || {};
    const m3 = extra.DGS3MO;
    const tenors = [
      { k: '3M', s: m3 ? { value: m3.value, dates: m3.history.map((p) => p[0]), vals: m3.history.map((p) => p[1]), asOf: m3.date } : null },
      ...['ust2', 'ust5', 'ust10', 'ust30'].map((id) => {
        const mt = lookup[id];
        return { k: mt.curve, id, s: mt.value != null ? { value: mt.value, dates: mt.historyDates, vals: mt.history, asOf: mt.asOf } : null };
      }),
    ];
    const live = tenors.every((t) => t.s);
    const W = 420, H = 170, L = 34, R = 14, T = 12, B = 24;
    const xs = tenors.map((_, i) => L + (i / (tenors.length - 1)) * (W - L - R));
    let svg = '', legend = '', ref = '';

    if (live) {
      const latest = tenors.map((t) => t.s.asOf).sort().pop();
      const series = [
        { name: 'Now', cls: 'c-now', pts: tenors.map((t) => t.s.value) },
        { name: '1M ago', cls: 'c-1m', pts: tenors.map((t) => asOf(t.s.dates, t.s.vals, shift(latest, 30))) },
        { name: '1Y ago', cls: 'c-1y', pts: tenors.map((t) => asOf(t.s.dates, t.s.vals, shift(latest, 365))) },
      ].filter((s) => s.pts.every((v) => v != null));
      const all = series.flatMap((s) => s.pts);
      let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * 0.12 || 0.25; lo -= pad; hi += pad;
      const ticks = niceTicks(lo, hi); lo = Math.min(lo, ticks[0]); hi = Math.max(hi, ticks[ticks.length - 1]);
      const y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
      svg += ticks.map((t) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/><text class="tick" x="${L - 6}" y="${y(t) + 3}" text-anchor="end">${fmt(t, 2)}</text>`).join('');
      svg += series.slice().reverse().map((s) => `<polyline class="${s.cls}" points="${s.pts.map((v, i) => `${xs[i]},${y(v)}`).join(' ')}"/>`
        + s.pts.map((v, i) => `<circle class="${s.cls}" cx="${xs[i]}" cy="${y(v)}" r="${s.cls === 'c-now' ? 3 : 2}"/>`).join('')).join('');
      legend = `<div class="legend">${series.map((s) => `<span><i class="${s.cls}"></i>${s.name}</span>`).join('')}<span class="muted">as of ${shortDate(latest)}</span></div>`;
    } else {
      svg += [0, 1, 2, 3].map((i) => { const yy = T + i * ((H - T - B) / 3); return `<line class="grid" x1="${L}" y1="${yy}" x2="${W - R}" y2="${yy}"/>`; }).join('');
      ref = '<div class="chart-empty">Awaiting data</div>';
    }
    svg += tenors.map((t, i) => `<text class="tick" x="${xs[i]}" y="${H - 6}" text-anchor="middle">${t.k}</text>`).join('');

    const chart = `<div class="chart-frame"><svg viewBox="0 0 ${W} ${H}" class="chart">${svg}</svg>${ref}</div>${legend}`;
    const row = tenors.map((t) => `<div class="yc-cell"${t.id ? ` data-metric="${t.id}"` : ''}><div class="muted">${t.k}</div><div class="kpi-value sm">${t.s ? fmt(t.s.value, 2) : ND}</div></div>`).join('');
    return panel({ id: 'us' }, { id: 'curve', title: 'Treasury Yield Curve' }, chart + `<div class="yc-row">${row}</div>`, 'Daily · FRED (DGS)');
  }

  function fomcPanel(lookup) {
    const ff = lookup.ff_target || {};
    const rows = [
      ['Current target range', ff.display ? `<a href="#" data-metric="ff_target" class="link">${esc(ff.display)}%</a>` : ND],
      ['Last change', ff.lastChange ? `${shortDate(ff.lastChange)} <span class="muted">(from ${esc(ff.prevDisplay || '')})</span>` : ND],
      ['Effective rate (EFFR)', lookup.effr && lookup.effr.value != null ? `${fmt(lookup.effr.value, 2)}% <span class="muted">${esc(lookup.effr.period)}</span>` : ND],
    ];
    const body = `
      <table class="kv">${rows.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</table>
      <p class="panel-note">All values from FRED (DFEDTARL, DFEDTARU, EFFR). FOMC meeting calendar (not on FRED):
        <a class="link" href="https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm" target="_blank" rel="noopener">federalreserve.gov ↗</a></p>`;
    return panel({ id: 'us' }, { id: 'fomc', title: 'Fed Policy Rate' }, body, 'FRED');
  }

  /* ============================================================
     Section 04 · Markets page (Brazilian client lens)
     ============================================================ */
  const shortDay = (iso) => { if (!iso) return ''; const [, m, d] = iso.split('-').map(Number); return `${MONTHS[m - 1]} ${d}`; };
  const mval = (mt) => (mt.value == null ? '—' : fmt(mt.value, dp(mt)) + (mt.kind === 'yield' ? '%' : ''));
  const NOT_CONNECTED = 'Not connected';
  const asOfLabel = (mt) => (mt.value == null ? NOT_CONNECTED : isMonthly(mt) ? `${mt.period} avg` : shortDay(mt.asOf));

  // Card sparkline: ~1 month of daily data (or 12 monthly points), dashed line at the starting value
  function cardSpark(mt, w = 120, h = 34) {
    if (!mt.history || mt.history.length < 2) return `<svg class="mc-spark" viewBox="0 0 ${w} ${h}"><line class="base" x1="0" x2="${w}" y1="${h / 2}" y2="${h / 2}"/></svg>`;
    const ys = mt.history.slice(isMonthly(mt) ? -13 : -23);
    const min = Math.min(...ys), max = Math.max(...ys), r = max - min || 1;
    const Y = (v) => (h - 3 - ((v - min) / r) * (h - 6)).toFixed(1);
    const pts = ys.map((v, k) => `${((k / (ys.length - 1)) * w).toFixed(1)},${Y(v)}`).join(' ');
    const up = ys[ys.length - 1] >= ys[0];
    return `<svg class="mc-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><line class="base" x1="0" x2="${w}" y1="${Y(ys[0])}" y2="${Y(ys[0])}"/><polyline class="${up ? 'line-up' : 'line-down'}" points="${pts}"/></svg>`;
  }

  function chgPill(mt) {
    const h = headline(mt);
    if (!h || !isNum(h.x)) return `<span class="chg-pill na">—</span>`;
    const c = dirCls(h.x), arrow = c === 'up' ? '▲' : c === 'down' ? '▼' : '■';
    return `<span class="tri ${c}">${arrow}</span><span class="chg-pill ${c}">${fmtChg(h.x, unitByKind(mt.kind))}</span>${h.lbl !== '1D' ? `<span class="chg-lbl">${h.lbl}</span>` : ''}`;
  }

  // opts.label replaces the name (used by Global Pulse), opts.sub shows under it
  function marketCard(mt, opts = {}) {
    if (!mt) return '';
    const na = mt.value == null;
    const sub = opts.sub || (opts.label ? (mt.short || mt.name) : '');
    return `
      <button class="mcard${na ? ' na' : ''}${opts.big ? ' big' : ''}" data-metric="${esc(mt.id)}">
        <div class="mc-name">${esc(opts.label || mt.short || mt.name)}</div>
        ${sub ? `<div class="mc-sub">${esc(sub)}</div>` : ''}
        <div class="mc-val">${na ? '—' : mval(mt)}</div>
        <div class="mc-chg">${na ? `<span class="mc-na">${NOT_CONNECTED}</span>` : chgPill(mt)}</div>
        ${cardSpark(mt)}
        <div class="mc-foot"><span>${esc(mt.country || '')}</span><span>${na ? '' : `<em class="mc-per">${isMonthly(mt) ? '12M' : '1M'} chart · </em>${esc(asOfLabel(mt))}`}</span></div>
      </button>`;
  }

  // Compact row: name · value · move · as-of
  function quoteRow(mt) {
    if (!mt) return '';
    const na = mt.value == null, h = headline(mt);
    return `
      <div class="qrow${na ? ' na' : ''}" data-metric="${esc(mt.id)}">
        <div class="q-name"><b>${esc(mt.short || mt.name)}</b><span>${esc(mt.quote || mt.unit || '')}</span></div>
        <div class="q-val">${na ? '—' : mval(mt)}</div>
        <div class="q-chg">${na ? '' : h && isNum(h.x) ? perfCell(h.x, unitByKind(mt.kind)) + (h.lbl !== '1D' ? `<i>${h.lbl}</i>` : '') : ND}</div>
        <div class="q-asof">${esc(asOfLabel(mt))}</div>
      </div>`;
  }

  // Value + move stacked, for the drivers comparison table
  function cellPair(mt) {
    if (!mt) return `<td class="dv na">${ND}</td>`;
    if (mt.value == null) return `<td class="dv na" data-metric="${esc(mt.id)}"><b>${esc(mt.short || mt.name)}</b><span class="muted">${NOT_CONNECTED}</span></td>`;
    const h = headline(mt);
    return `<td class="dv" data-metric="${esc(mt.id)}"><b>${esc(mt.short || mt.name)}</b><span class="dv-v">${mval(mt)}</span>`
      + `<span class="dv-c">${h && isNum(h.x) ? perfCell(h.x, unitByKind(mt.kind)) : ND}<i>${h ? (h.lbl === '1D' ? shortDay(mt.asOf) : h.lbl + ' · ' + mt.period) : ''}</i></span></td>`;
  }

  // Heat-shaded performance cell
  const HEAT = { '%': { d1: 2, w1: 4, m1: 8, ytd: 20, y1: 30 }, bp: { d1: 10, w1: 25, m1: 50, ytd: 100, y1: 150 } };
  function heatCell(x, unit, col) {
    if (!isNum(x)) return `<td class="c-num heat">${ND}</td>`;
    const a = (0.1 + Math.min(1, Math.abs(x) / HEAT[unit][col]) * 0.5).toFixed(2);
    const bg = x > 0 ? `rgba(46,160,67,${a})` : x < 0 ? `rgba(218,54,51,${a})` : 'transparent';
    return `<td class="c-num heat" style="background:${bg}">${fmtChg(x, unit)}</td>`;
  }

  function perfTable(sec, view) {
    const g = sec.groups.find((x) => x.id === view.ptab) || sec.groups[0];
    const tabs = sec.groups.map((x) => `<button class="seg-btn${x === g ? ' on' : ''}" data-ptab="${x.id}">${esc(x.short || x.title)}</button>`).join('');
    const note = (g.id === 'rates' || g.id === 'brazil') ? '<p class="mk-note">Yields in %, changes in basis points (1 bp = 0.01%). Yields and bond prices move in opposite directions: yield ↑ = price ↓. Spreads in bp.</p>'
      : g.id === 'fx' ? '<p class="mk-note">Each pair shows its quotation convention. For USD/xxx pairs, up = US dollar stronger. For EUR/USD, GBP/USD and AUD/USD, up = that currency stronger.</p>' : '';
    const rows = g.metrics.map((mt) => {
      const p = mt.perf || {}, u = unitByKind(mt.kind), na = mt.value == null;
      return `
        <tr data-metric="${esc(mt.id)}" class="${na ? 'na' : ''}">
          <td class="c-name sticky"><div class="m-name">${esc(mt.name)}</div><div class="m-sub">${esc(mt.quote || [mt.country, mt.unit].filter(Boolean).join(' · '))}</div></td>
          <td class="c-num c-val">${na ? ND : mval(mt)}</td>
          ${na ? `<td colspan="5" class="c-na">Not connected: needs a market-data provider</td>` : ['d1', 'w1', 'm1', 'ytd', 'y1'].map((k) => heatCell(p[k], u, k)).join('')}
          <td class="c-trend">${na ? '' : spark(sliceDays(mt, 365).vals)}</td>
          <td class="c-asof">${na ? '' : `${esc(asOfLabel(mt))}<span>${esc(mt.dataType)}</span>`}</td>
        </tr>`;
    }).join('');
    return `
      <section class="mk-block" id="perf">
        <div class="mk-head"><h2>Performance</h2><div class="seg seg-sm">${tabs}</div></div>
        ${note}
        <div class="hscroll"><table class="mt perf">
          <thead><tr><th class="c-name sticky">Instrument</th><th class="c-num">Last</th><th class="c-num">1D</th><th class="c-num">1W</th><th class="c-num">1M</th><th class="c-num">YTD</th><th class="c-num">1Y</th><th class="c-trend">1Y chart</th><th class="c-asof">As of</th></tr></thead>
          <tbody>${rows}</tbody>
        </table></div>
      </section>`;
  }

  const block = (letter, title, meta, body) => `
    <section class="mk-block">
      <div class="mk-head"><h2>${letter ? `<span class="mk-letter">${letter}</span>` : ''}${title}</h2>${meta ? `<span class="mk-meta">${meta}</span>` : ''}</div>
      ${body}
    </section>`;

  function marketsPage(sec, lookup, view) {
    const all = sec.groups.flatMap((g) => g.metrics.map((mt) => Object.assign(mt, { _cls: g.id })));
    const live = all.filter((mt) => mt.value != null);
    const L = (id) => lookup[id];
    const region = sec.regions.find((r) => r.id === view.region) || sec.regions[0];

    // Header
    let html = `
      <div class="sec-head mk-top">
        <div class="sec-title">
          <span class="sec-num">${sec.num}</span><h1>${esc(sec.title)}</h1>
          <span class="badge badge-amber">END OF DAY</span>
        </div>
        <p class="mk-sub">Global markets through a Brazilian lens. Official sources only: FRED, Banco Central do Brasil and Tesouro Nacional. No real-time quotes: US data lags 1–2 days. USD/BRL, major currencies and DXY are daily BCB PTAX fixings (~13h Brasília). Other currencies are weekly. Foreign 10Y yields and most commodities are monthly averages. ${live.length} of ${all.length} instruments connected.</p>
      </div>`;

    // A. Global market pulse
    html += block('A', 'Global Market Pulse', 'the five things to check first',
      `<div class="mcards pulse">${sec.pulse.map((p) => marketCard(L(p.id), { label: p.label, sub: p.sub })).join('')}</div>`);

    // B. Brazil market monitor
    html += block('B', 'Brazil Market Monitor', 'BCB · Tesouro Nacional',
      `<div class="mcards">${sec.brazil.map((id) => marketCard(L(id))).join('')}</div>`);

    // C. Global drivers
    const seg = sec.regions.map((r) => `<button class="seg-btn${r === region ? ' on' : ''}" data-region="${r.id}">${r.label}</button>`).join('');
    const eqIds = [...new Set(region.countries.map((c) => c.eq).filter(Boolean))];
    const rows = region.countries.map((c) => `
      <tr><th class="dv-country">${esc(c.name)}</th>${cellPair(L(c.eq))}${cellPair(c.y10 && L(c.y10))}${cellPair(L(c.fx))}</tr>`).join('');
    html += block('C', 'Global Drivers', '', `
      <div class="seg seg-lg">${seg}</div>
      <div class="mcards">${eqIds.map((id) => marketCard(L(id))).join('')}</div>
      <div class="mk-sub2">Compare: equity index · 10Y government yield · currency vs. USD</div>
      <div class="hscroll drivers-wrap"><table class="drivers">
        <thead><tr><th></th><th>Equities</th><th>10Y yield</th><th>Currency</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>`);

    // D. Commodities
    const com = sec.groups.find((g) => g.id === 'commodity').metrics;
    const subs = [['energy', 'Energy'], ['metals', 'Metals'], ['ag', 'Agriculture']];
    html += block('D', 'Commodities', 'key to Brazil\'s export economy',
      `<div class="snaps snaps-3">${subs.map(([k, t]) => `<div class="snap"><div class="snap-h">${t}</div><div class="qlist">${com.filter((mt) => mt.sub === k).map(quoteRow).join('')}</div></div>`).join('')}</div>`);

    // E. Volatility & credit
    const risk = sec.groups.find((g) => g.id === 'risk').metrics.concat([L('brcds')]);
    const half = Math.ceil(risk.length / 2);
    html += block('E', 'Volatility & Credit', 'spreads in bp',
      `<div class="snaps"><div class="qlist">${risk.slice(0, half).map(quoteRow).join('')}</div><div class="qlist">${risk.slice(half).map(quoteRow).join('')}</div></div>`);

    // Movers & signals
    const movers = live.filter((mt) => (mt._cls === 'equity' || mt._cls === 'commodity' || mt.id === 'usdbrl') && !isMonthly(mt) && mt.perf && isNum(mt.perf.d1))
      .sort((a, b) => b.perf.d1 - a.perf.d1);
    const mrow = (mt) => `<div class="mv" data-metric="${esc(mt.id)}"><span>${esc(mt.short || mt.name)} <i>${shortDay(mt.asOf)}</i></span>${perfCell(mt.perf.d1, '%')}</div>`;
    const lead = movers.slice(0, 3), lag = movers.slice(-3).reverse().filter((mt) => !lead.includes(mt));
    const board = sec.regions.map((r) => {
      const xs = [...new Set(r.countries.map((c) => c.eq))].map(L).filter(Boolean), got = xs.filter((mt) => mt.perf && isNum(mt.perf.d1));
      const avg = got.length ? got.reduce((a, mt) => a + mt.perf.d1, 0) / got.length : null;
      return `<div class="mv"><span>${r.label} <i>${got.length}/${xs.length} indices</i></span>${perfCell(avg, '%')}</div>`;
    }).join('');
    const breadth = sec.groups.map((g) => {
      const xs = g.metrics.filter((mt) => mt.perf && isNum(mt.perf.d1));
      const up = xs.filter((mt) => mt.perf.d1 > 0).length, dn = xs.filter((mt) => mt.perf.d1 < 0).length;
      return `<div class="mv"><span>${esc(g.short || g.title)}</span><span class="br"><b class="up">▲ ${up}</b> <b class="down">▼ ${dn}</b></span></div>`;
    }).join('');
    const odd = live.filter((mt) => mt.perf && isNum(mt.perf.z) && Math.abs(mt.perf.z) >= 2).sort((a, b) => Math.abs(b.perf.z) - Math.abs(a.perf.z));
    const oddHtml = odd.length
      ? odd.map((mt) => `<div class="mv" data-metric="${esc(mt.id)}"><span>${esc(mt.short || mt.name)} <i>${shortDay(mt.asOf)}</i></span><span>${perfCell(mt.perf.d1, unitByKind(mt.kind))} <b class="z">${fmt(Math.abs(mt.perf.z), 1)}×</b></span></div>`).join('')
      : '<div class="mv muted">No daily move beyond 2× its typical size.</div>';
    html += block('', 'Movers &amp; Signals', 'latest daily move', `
      <div class="movers">
        <div class="mv-box"><div class="snap-h">Leaders</div>${lead.map(mrow).join('') || '<div class="mv muted">—</div>'}</div>
        <div class="mv-box"><div class="snap-h">Laggards</div>${lag.map(mrow).join('') || '<div class="mv muted">—</div>'}</div>
        <div class="mv-box"><div class="snap-h">Regions · avg equity move</div>${board}</div>
        <div class="mv-box"><div class="snap-h">Breadth · up vs down</div>${breadth}</div>
        <div class="mv-box mv-wide"><div class="snap-h">Unusual moves <i>(≥ 2× typical daily move, past year)</i></div>${oddHtml}</div>
      </div>`);

    html += perfTable(sec, view);
    return html;
  }

  /* ============================================================
     AI analysis panel (US page). Text by Claude; values in chips come from the data.
     ============================================================ */
  const SIGNAL = { positive: 'up', negative: 'down', mixed: 'amber', neutral: 'flat' };
  const fmtWhen = (iso) => { const d = new Date(iso); return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

  function evChips(ids, lookup) {
    return (ids || []).map((id) => {
      const mt = lookup[id];
      if (!mt) return '';
      return `<button class="ev" data-metric="${esc(id)}" title="${esc(mt.name)}"><span>${esc(mt.short || mt.name)}</span><b>${val(mt)}</b><i>${esc(mt.period || '')}</i></button>`;
    }).join('');
  }

  function aiPanel(sec, lookup) {
    const A = window.MUNDO_ANALYSIS && window.MUNDO_ANALYSIS[sec.id];
    if (!A || !A.analysis) {
      return `<section class="ai ai-empty"><div class="ai-h"><span class="ai-tag">DAILY DIGEST</span><span class="muted">Not generated yet. It runs only when you ask for it (GitHub → Actions → Run workflow → "Run the AI analysis").</span></div></section>`;
    }
    const a = A.analysis;
    if (!a.reading) {                                // older format: headline + summary only
      return `<section class="ai"><div class="ai-h"><span class="ai-tag">AI BRIEF</span><span class="ai-meta">Claude · ${esc(fmtWhen(A.generatedAt))}</span></div>
        <h2 class="ai-headline">${esc(a.headline)}</h2><p class="ai-summary">${esc(a.summary || '')}</p></section>`;
    }
    // Digest: 3 short lines (older briefs without one: built from the first reading, expectation and client point)
    const first = (t) => String(t || '').split(/(?<=[.!?])\s+(?=[A-Z])/)[0];   // first sentence
    const digest = (a.digest && a.digest.length) ? a.digest
      : [first(a.reading[0] && a.reading[0].point), a.expectations[0] ? `${a.expectations[0].what}${a.expectations[0].when ? ` (${a.expectations[0].when})` : ''}` : '', first(a.clients[0])].filter(Boolean);
    const chips = (ev) => (ev && ev.length ? `<div class="evs">${evChips(ev, lookup)}</div>` : '');
    const reading = a.reading.map((x, k) => `
      <li><span class="ai-n">${k + 1}</span><div><p class="ai-pt">${esc(x.point)}</p><p class="ai-why"><b>Why</b> ${esc(x.why)}</p>${chips(x.evidence)}</div></li>`).join('');
    const warnings = a.warnings.map((x) => `
      <li><p class="ai-pt"><span class="ai-warn">⚠</span> ${esc(x.title)}</p><p class="ai-why">${esc(x.detail)}</p>${chips(x.evidence)}</li>`).join('');
    const expect = a.expectations.map((x) => `
      <li><p class="ai-pt">${esc(x.what)}${x.when ? ` <span class="ai-when">${esc(x.when)}</span>` : ''}</p><p class="ai-why">${esc(x.detail)}</p></li>`).join('');
    const clients = a.clients.map((x) => `<li>${esc(x)}</li>`).join('');
    const terms = (a.terms || []).map((t) => `<li><b>${esc(t.term)}</b> ${esc(t.meaning)}</li>`).join('');
    const R = A.research || {};
    const sources = (R.sources || []).map((x) => {
      let host = ''; try { host = new URL(x.url).hostname.replace(/^www./, ''); } catch { /* keep empty */ }
      return `<li><a class="link" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title)}</a> <span class="muted">${esc(host)}</span></li>`;
    }).join('');
    return `
      <section class="ai">
        <div class="ai-h">
          <span class="ai-tag">DAILY DIGEST</span>
          <span class="ai-phase ai-tone-${esc(a.regime.tone)}">${esc(a.regime.label)}</span>
          <span class="ai-meta">Claude · ${esc(fmtWhen(A.generatedAt))}${sources ? ' · with web research' : ''}</span>
        </div>
        <h2 class="ai-headline">${esc(a.headline)}</h2>
        <ul class="ai-digest">${digest.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <details class="ai-full"><summary>Full analysis</summary>
        <div class="ai-cols">
          <div class="ai-col"><h3>The reading</h3><ol class="ai-list ai-read">${reading}</ol></div>
          <div class="ai-col"><h3>Warnings</h3><ul class="ai-list">${warnings}</ul></div>
          <div class="ai-col"><h3>What's expected</h3><ul class="ai-list">${expect}</ul></div>
        </div>
        <div class="ai-clients"><h3>For your Brazilian clients</h3><ul>${clients}</ul></div>
        ${terms || sources ? `<details class="ai-more"><summary>Terms${sources ? ' · sources' : ''}</summary>
          ${terms ? `<div class="ai-sec"><h3>Terms</h3><ul class="ai-terms">${terms}</ul></div>` : ''}
          ${sources ? `<div class="ai-sec"><h3>Sources from the web research</h3><ul class="ai-src">${sources}</ul></div>` : ''}
        </details>` : ''}
        <p class="ai-disclaimer">AI-generated by Claude (${esc(A.model)}) from the official data on this page (downloaded ${esc(fmtWhen(A.dataDownloadedAt))}) plus a web search for recent context. Numbers in the chips come straight from the data; explanations and news are the model's reading. Check before using with clients. Not investment advice.</p>
        </details>
      </section>`;
  }

  /* ============================================================
     Release calendar (US page): official upcoming release dates (FRED)
     ============================================================ */
  const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const nyToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });   // YYYY-MM-DD
  const daysBetween = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
  const calDate = (iso) => { const d = new Date(iso + 'T00:00:00Z'); return `${WEEKDAYS[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`; };
  function countdown(n) {
    if (n === 0) return '<span class="cd cd-today">TODAY</span>';
    if (n === 1) return '<span class="cd cd-soon">TOMORROW</span>';
    if (n <= 7) return `<span class="cd cd-soon">IN ${n} DAYS</span>`;
    return `<span class="cd">IN ${n} DAYS</span>`;
  }

  function calendarPanel(sec, lookup) {
    const cal = MUNDO.data && MUNDO.data.calendars && MUNDO.data.calendars[sec.id];
    if (!cal) return '';
    const today = nyToday();
    const all = sec.groups.flatMap((g) => g.metrics);
    const rel = new Map();                       // release → { name, next, daily, metrics }
    for (const mt of all) {
      if (mt.calendar === 'fomc') continue;      // policy rate: changes only on FOMC decision days (row below)
      const c = cal[mt.id];
      if (!c) continue;
      const next = (c.next || []).find((d) => d >= today);
      if (!next) continue;
      const key = c.daily ? 'daily' : c.releaseId;
      if (!rel.has(key)) rel.set(key, { name: c.daily ? 'Rates & yields: every business day' : c.release, next, daily: c.daily, metrics: [] });
      const r = rel.get(key);
      if (next < r.next) r.next = next;
      r.metrics.push(mt);
    }
    // FOMC decisions: dates from the Federal Reserve Board's own calendar feed
    const fomc = MUNDO.data && MUNDO.data.fomc && MUNDO.data.fomc[sec.id];
    const nextMtg = fomc && (fomc.next || []).find((d) => d.date >= today);
    if (nextMtg) {
      const mins = (fomc.minutes || []).find((d) => d.date > nextMtg.date);
      const subParts = [nextMtg.note.replace(/s*Press Conferences*/i, '').trim(), nextMtg.time ? `statement ${nextMtg.time} ET` : '',
        /Press Conference/i.test(nextMtg.note) ? 'press conference after' : '', mins ? `minutes ${calDate(mins.date)}` : ''].filter(Boolean);
      rel.set('fomc', { name: 'FOMC rate decision', next: nextMtg.date, daily: false, fomc: true, sub: subParts.join(' · '),
        metrics: all.filter((mt) => mt.calendar === 'fomc') });
    }
    // ISM: no official calendar API. ISM releases on the first business day of the month, 10:00 ET (expected date).
    //      Manufacturing: 1st business day · Services: 3rd business day.
    const ISM_DAY = { Manufacturing: [1, 'first'], Services: [3, 'third'] };
    const nthBiz = (yy, mm, n) => { const d = new Date(Date.UTC(yy, mm - 1, mm === 1 ? 2 : 1));
      const labor = (x) => mm === 9 && x.getUTCDay() === 1 && x.getUTCDate() <= 7;   // Labor Day
      for (;;) { if (![0, 6].includes(d.getUTCDay()) && !labor(d) && --n === 0) return d.toISOString().slice(0, 10); d.setUTCDate(d.getUTCDate() + 1); } };
    for (const mt of all.filter((x) => x.ism && ISM_DAY[x.ism])) {
      const [n, word] = ISM_DAY[mt.ism];
      const [y, mo] = today.split('-').map(Number);
      let next = nthBiz(y, mo, n);
      if (next < today) next = mo === 12 ? nthBiz(y + 1, 1, n) : nthBiz(y, mo + 1, n);
      rel.set('ism-' + mt.ism, { name: `ISM ${mt.ism} PMI® Report On Business®`, next, daily: false,
        sub: `Expected date: ISM publishes it on the ${word} business day of the month, 10:00 ET`, metrics: [mt] });
    }
    const rows = [...rel.values()].sort((a, b) => (a.daily - b.daily) || a.next.localeCompare(b.next));
    const chip = (mt) => `<button class="ev" data-metric="${esc(mt.id)}"><span>${esc(mt.short || mt.name)}</span></button>`;
    const html = rows.map((r) => {
      const n = daysBetween(today, r.next);
      const core = r.metrics.filter((mt) => mt.core), more = r.metrics.filter((mt) => !mt.core);
      const soon = n <= 7 && !r.daily;
      const cls = ['cal-row', soon ? 'cal-soon' : '', r.daily ? 'cal-daily' : '', core.length ? '' : 'more-row'].filter(Boolean).join(' ');
      const when = r.daily ? `<b>Daily</b><span class="cd">next ${calDate(r.next)}</span>` : `<b>${calDate(r.next)}</b>${countdown(n)}`;
      const moreChips = more.length ? `<span class="cal-more">${more.map(chip).join('')}</span>` : '';
      return `
        <div class="${cls}">
          <div class="cal-when">${when}</div>
          <div class="cal-what"><div class="cal-rel">${esc(r.name)}</div>${r.sub ? `<div class="cal-sub">${esc(r.sub)}</div>` : ''}<div class="evs">${core.map(chip).join('')}${moreChips}</div></div>
        </div>`;
    }).join('');
    const extra = rows.filter((r) => !r.metrics.some((mt) => mt.core)).length;
    const upcoming = rows.filter((r) => !r.daily && r.metrics.some((mt) => mt.core) && daysBetween(today, r.next) <= 7).length;
    const notes = (sec.fomc && !nextMtg ? `
        <div class="cal-row cal-note"><div class="cal-when"><b>FOMC</b><span class="cd">next date pending</span></div>
          <div class="cal-what"><div class="cal-rel">Next FOMC meeting not yet on the Fed's published calendar</div>
          <div class="cal-sub">Official calendar: <a class="link" href="https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm" target="_blank" rel="noopener">federalreserve.gov ↗</a></div></div></div>` : '');
    const meta = upcoming ? `<span class="cd cd-soon">${upcoming} coming up this week</span>` : 'Official dates · FRED';
    const moreBtn = extra ? `<button class="more-btn" data-more>Show ${extra} more release${extra > 1 ? 's' : ''} ▾</button>` : '';
    return `
      <section class="panel cal" id="g-${sec.id}-calendar">
        <header class="panel-head">
          <h2>Release Calendar<span class="panel-q">When does each indicator update?</span></h2>
          <span class="panel-meta">${meta}</span>
        </header>
        <div class="cal-list">${html}${notes}</div>
        ${moreBtn}
        <p class="panel-note">Release dates from the agencies' official schedules via FRED; FOMC dates from the Federal Reserve Board's calendar; ISM date expected from its fixed schedule (US Eastern time). Chips show the indicators each release updates; click one to open it.</p>
      </section>`;
  }

  /* ---------- Section page ---------- */
  function sectionPage(sec, lookup, view) {
    if (sec.layout === 'markets') return marketsPage(sec, lookup, view);
    let html = sectionHeader(sec);
    if (sec.status !== 'active') {
      html += `<div class="notice">Structure only. Metric definitions (source, series, frequency, benchmark) will be added when this section is built out. See README roadmap.</div>`;
    }
    if (sec.id === 'us' || sec.id === 'br') html += aiPanel(sec, lookup);   // daily digest first, full analysis on expand
    if (sec.summary) html += kpiStrip(sec.summary, lookup, sec.id);
    if (sec.calendar) html += calendarPanel(sec, lookup);
    if (sec.parent === 'economy') return html;   // Economy pages end here: digest, indicator strip, release calendar

    const panels = sec.groups.map((g) =>
      g.type === 'topics' ? topicsPanel(sec, g) :
      g.type === 'matrix' ? matrixPanel(sec, g) :
      metricTable(sec, g));

    if (sec.extras) {
      const extra = [];
      if (sec.extras.includes('yieldCurve')) extra.push(yieldCurvePanel(lookup));
      if (sec.extras.includes('fomc')) extra.push(fomcPanel(lookup));
      const ri = sec.groups.findIndex((g) => g.id === 'conditions' || g.id === 'rates');
      panels.splice(ri >= 0 ? ri + 1 : panels.length, 0, `<div class="panel-pair">${extra.join('')}</div>`);
    }
    html += `<div class="grid ${sec.status === 'active' ? 'grid-2' : 'grid-auto'}">${panels.join('')}</div>`;
    return html;
  }

  /* ---------- Detail drawer ---------- */
  function fredLinks(series) {
    if (!series) return ND;
    return series.split(/\s*\/\s*/).map((s) =>
      `<a class="link mono" href="https://fred.stlouisfed.org/series/${encodeURIComponent(s)}" target="_blank" rel="noopener">${esc(s)} ↗</a>`).join(' ');
  }

  // Returns { html, geom }. geom drives the hover readout (see app.js).
  function drawer(mt, sec, g, rangeKey = DEFAULT_RANGE) {
    const chart = (mt.value == null && mt.kind)
      ? { html: `<div class="chart-frame tall"><div class="chart-empty">Not connected yet. This instrument needs a market-data provider (next phase).</div></div>`, geom: null }
      : drawerChart(mt, rangeKey);
    const rows = [
      ['Latest', `${val(mt)}${mt.kind === 'yield' && mt.value != null ? '%' : ''} ${mt.asOf ? `<span class="muted">${shortDate(mt.asOf)}</span>` : ''}`],
      ['Previous', `${prevVal(mt)} ${mt.prevDate ? `<span class="muted">${shortDate(mt.prevDate)}</span>` : ''}`],
      ['Change', change(mt)],
      ...(mt.quote ? [['Quotation', esc(mt.quote)]] : []),
      ['Observation period', txt(mt.period)], ['Frequency', txt(mt.freq)], ['Unit', txt(mt.unit)],
      ...(mt.dataType ? [['Data type', esc(mt.dataType)]] : []),
      ...(mt.stale ? [['Status', '<span class="amber">Source unavailable at the last refresh: showing the last published data</span>']] : []),
      ...(mt.benchmark ? [['Benchmark', txt(mt.benchmark)]] : []),
      ['Source', txt(mt.source)],
      ...(mt.bond ? [['Bond used', esc(mt.bond)]] : []),
      ['Series', mt.fred && mt.fredLink !== false ? fredLinks(mt.series) : txt(mt.series)],
      ['Data from', mt.origin ? esc(mt.origin) : ND],
    ];
    const p = mt.perf;
    const perfStrip = p ? `
        <div class="perf-strip">${[['1D', 'd1'], ['1W', 'w1'], ['1M', 'm1'], ['YTD', 'ytd'], ['1Y', 'y1']].map(([l, k]) =>
          `<div><span>${l}</span>${perfCell(p[k], p.unit)}</div>`).join('')}</div>` : '';
    const html = `
      <header class="drawer-head">
        <div class="grab" aria-hidden="true"></div>
        <div>
          <div class="crumb">${sec.num} · ${esc(sec.short)} › ${esc(g.title)}</div>
          <h3>${esc(mt.name)}</h3>
        </div>
        <button class="x" data-close aria-label="Close">✕</button>
      </header>
      <div class="drawer-body">
        <div class="drawer-hero"><span class="kpi-value lg">${val(mt)}</span> <span class="muted">${esc(mt.unit || '')}</span> ${mt.value == null ? noData : change(mt)}</div>
        ${perfStrip}
        ${mt.explain ? `
        <div class="explain">
          <div class="ex-block"><div class="ex-label">What it is</div><p>${esc(mt.explain.what)}</p></div>
          <div class="ex-block"><div class="ex-label">How to read it</div><p>${esc(mt.explain.read)}</p></div>
          ${mt.explain.br ? `<div class="ex-block ex-br"><div class="ex-label">Why it matters for Brazil</div><p>${esc(mt.explain.br)}</p></div>` : ''}
        </div>` : ''}
        <div id="drawerChart">${chart.html}</div>
        <table class="kv">${rows.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</table>
        ${mt.note ? `<p class="panel-note">${esc(mt.note)}</p>` : ''}
      </div>`;
    return { html, geom: chart.geom };
  }

  // Hover readout text for point i of a chart
  const hoverText = (geom, i) => `<b>${fmt(geom.vals[i], geom.d)}</b> <span>${shortDate(geom.dates[i])}</span>`;

  return { sectionPage, drawer, drawerChart, hoverText, perf, esc, statusBadge, DEFAULT_RANGE };
})();
