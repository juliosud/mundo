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

  function change(mt) {
    if (!isNum(mt.value) || !isNum(mt.previous)) return ND;
    const d = mt.value - mt.previous;
    const p = Math.max(dp(mt), /%|pp/.test(mt.unit || '') ? 2 : dp(mt));
    const r = Number(d.toFixed(p));
    const cls = r > 0 ? 'up' : r < 0 ? 'down' : 'flat';
    return `<span class="${cls}">${r > 0 ? '+' : ''}${fmt(r, p)}</span>`;
  }

  /* ---------- Sparkline ---------- */
  function spark(history, w = 84, h = 22) {
    if (Array.isArray(history) && history.length > 1) {
      const ys = history.map(Number), min = Math.min(...ys), max = Math.max(...ys), r = max - min || 1;
      const pts = ys.map((y, i) => `${((i / (ys.length - 1)) * w).toFixed(1)},${(h - 2 - ((y - min) / r) * (h - 4)).toFixed(1)}`).join(' ');
      const up = ys[ys.length - 1] >= ys[0];
      return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><polyline points="${pts}" class="${up ? 'line-up' : 'line-down'}"/></svg>`;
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
  function kpiStrip(ids, lookup) {
    const tiles = ids.map((id) => {
      const mt = lookup[id]; if (!mt) return '';
      return `
        <button class="kpi" data-metric="${esc(mt.id)}">
          <div class="kpi-label">${esc(mt.short || mt.name)}</div>
          <div class="kpi-value${mt.display ? ' kpi-range' : ''}">${val(mt)}</div>
          <div class="kpi-foot"><span>${change(mt)}</span><span class="muted">${txt(mt.period)}</span></div>
          <div class="kpi-unit">${esc(mt.unit || '')}</div>
        </button>`;
    }).join('');
    return `<div class="kpis">${tiles}</div>`;
  }

  /* ---------- Metric table panel ---------- */
  function metricRow(mt) {
    const sub = [mt.source, mt.series].filter(Boolean).map(esc).join(' · ');
    return `
      <tr data-metric="${esc(mt.id)}">
        <td class="c-name"><div class="m-name">${esc(mt.name)}</div>${sub ? `<div class="m-sub">${sub}</div>` : ''}</td>
        <td class="c-num c-val">${val(mt)}</td>
        <td class="c-num c-prev">${prevVal(mt)}</td>
        <td class="c-num">${change(mt)}</td>
        <td class="c-trend" title="${SPARK_LABEL[mt.freq] || ''}">${spark(mt.history ? sliceDays(mt, SPARK_DAYS[mt.freq] || 365).vals : null)}</td>
        <td class="c-unit">${txt(mt.unit)}</td>
        <td class="c-bench">${txt(mt.benchmark)}</td>
        <td class="c-period">${txt(mt.period)}</td>
        <td class="c-freq">${txt(mt.freq)}</td>
      </tr>`;
  }

  function panel(sec, g, body, meta) {
    return `
      <section class="panel" id="g-${sec.id}-${g.id}">
        <header class="panel-head">
          <h2>${esc(g.title)}</h2>
          <span class="panel-meta">${meta || ''}</span>
        </header>
        <div class="panel-body">${body}</div>
      </section>`;
  }

  function metricTable(sec, g) {
    const live = g.metrics.filter((mt) => mt.value != null).length;
    const body = `
      <div class="hscroll"><table class="mt">
        <thead><tr>
          <th class="c-name">Metric</th><th class="c-num">Latest</th><th class="c-num c-prev">Prev</th>
          <th class="c-num">Chg</th><th class="c-trend">Trend</th><th class="c-unit">Unit</th><th class="c-bench">Benchmark</th>
          <th class="c-period">Period</th><th class="c-freq">Freq</th>
        </tr></thead>
        <tbody>${g.metrics.map(metricRow).join('')}</tbody>
      </table></div>`;
    return panel(sec, g, body, `${live}/${g.metrics.length} live`);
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

  /* ---------- Section page ---------- */
  function sectionPage(sec, lookup) {
    let html = sectionHeader(sec);
    if (sec.status !== 'active') {
      html += `<div class="notice">Structure only. Metric definitions (source, series, frequency, benchmark) will be added when this section is built out. See README roadmap.</div>`;
    }
    if (sec.summary) html += kpiStrip(sec.summary, lookup);

    const panels = sec.groups.map((g) =>
      g.type === 'topics' ? topicsPanel(sec, g) :
      g.type === 'matrix' ? matrixPanel(sec, g) :
      metricTable(sec, g));

    if (sec.extras) {
      const extra = [];
      if (sec.extras.includes('yieldCurve')) extra.push(yieldCurvePanel(lookup));
      if (sec.extras.includes('fomc')) extra.push(fomcPanel(lookup));
      const ri = sec.groups.findIndex((g) => g.id === 'rates');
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
    const chart = drawerChart(mt, rangeKey);
    const rows = [
      ['Latest', `${val(mt)} ${mt.asOf ? `<span class="muted">${shortDate(mt.asOf)}</span>` : ''}`],
      ['Previous', `${prevVal(mt)} ${mt.prevDate ? `<span class="muted">${shortDate(mt.prevDate)}</span>` : ''}`],
      ['Change', change(mt)],
      ['Observation period', txt(mt.period)], ['Frequency', txt(mt.freq)], ['Unit', txt(mt.unit)],
      ['Benchmark', txt(mt.benchmark)], ['Source', txt(mt.source)], ['Series', fredLinks(mt.series)],
      ['Data from', mt.origin ? esc(mt.origin) : ND],
    ];
    const html = `
      <header class="drawer-head">
        <div>
          <div class="crumb">${sec.num} · ${esc(sec.short)} › ${esc(g.title)}</div>
          <h3>${esc(mt.name)}</h3>
        </div>
        <button class="x" data-close aria-label="Close">✕</button>
      </header>
      <div class="drawer-body">
        <div class="drawer-hero"><span class="kpi-value lg">${val(mt)}</span> <span class="muted">${esc(mt.unit || '')}</span> ${mt.value == null ? noData : change(mt)}</div>
        ${mt.explain ? `
        <div class="explain">
          <div class="ex-block"><div class="ex-label">What it is</div><p>${esc(mt.explain.what)}</p></div>
          <div class="ex-block"><div class="ex-label">How to read it</div><p>${esc(mt.explain.read)}</p></div>
        </div>` : ''}
        <div id="drawerChart">${chart.html}</div>
        <table class="kv">${rows.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</table>
        ${mt.note ? `<p class="panel-note">${esc(mt.note)}</p>` : ''}
      </div>`;
    return { html, geom: chart.geom };
  }

  // Hover readout text for point i of a chart
  const hoverText = (geom, i) => `<b>${fmt(geom.vals[i], geom.d)}</b> <span>${shortDate(geom.dates[i])}</span>`;

  return { sectionPage, drawer, drawerChart, hoverText, esc, statusBadge, DEFAULT_RANGE };
})();
