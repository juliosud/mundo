/* ============================================================
   App: hash router, navigation, drawer, clock.
   Routes: #/<sectionId>[/<groupId>] · #/economy/<us|br|eu>[/<groupId>]
   ============================================================ */
(function () {
  const { ui } = MUNDO;
  const sections = MUNDO.sections.slice().sort((a, b) => a.num.localeCompare(b.num));
  const $ = (s) => document.querySelector(s);
  const el = {
    sidebar: $('#sidebar'), tabbar: $('#tabbar'), main: $('#main'), status: $('#statusbar'),
    drawer: $('#drawer'), scrim: $('#scrim'), clock: $('#clock'), menu: $('#menuBtn'),
  };

  /* ---------- Merge data into the registry ---------- */
  // Only source of values: data/<sectionId>.js, generated from FRED by `npm run fetch`.
  const ALL = window.MUNDO_DATA || {};
  const files = Object.values(ALL);
  const DATA = files.length ? {
    generatedAt: files.map((f) => f.generatedAt).sort().pop(),
    source: 'FRED · Banco Central do Brasil · IBGE · Tesouro Nacional',
    errors: files.flatMap((f) => f.errors || []),
  } : null;
  MUNDO.data = { extra: (ALL.us && ALL.us.extra) || {}, calendars: Object.fromEntries(Object.entries(ALL).map(([k, v]) => [k, v.calendar || null])),
    fomc: Object.fromEntries(Object.entries(ALL).map(([k, v]) => [k, v.fomc || null])) };
  sections.forEach((s) => s.groups.forEach((g) => g.metrics.forEach((mt) => {
    const d = ALL[s.id] && ALL[s.id].series[mt.id];
    if (!d) return;
    Object.assign(mt, {
      value: d.value, previous: d.previous, period: d.period, asOf: d.date, prevDate: d.prevDate,
      display: d.display || null, prevDisplay: d.prevDisplay || null, lastChange: d.lastChange || null,
      history: d.history ? d.history.map((p) => p[1]) : null,
      historyDates: d.history ? d.history.map((p) => p[0]) : null,
      origin: d.origin || 'FRED', bond: d.bond || null, stale: !!d.stale,
      ...(d.dataType ? { dataType: d.dataType } : {}), ...(d.series ? { series: d.series } : {}), fredLink: d.fredLink !== false,
    });
    if (mt.historyDates) mt.perf = ui.perf(mt);   // 1D / 1W / 1M / YTD / 1Y + unusual-move check
  })));

  const pill = document.getElementById('dataPill');
  if (DATA) {
    const t = new Date(DATA.generatedAt);
    pill.className = 'pill pill-green';
    pill.textContent = `● DATA · ${t.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} ${t.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}`;
    pill.title = `Data downloaded from ${DATA.source} at ${t.toLocaleString()}. Run "npm run fetch" to refresh.`
      + (DATA.errors && DATA.errors.length ? `\nFailed: ${DATA.errors.join('; ')}` : '');
  }

  // Metric index per section: id -> { mt, g }
  const index = {};
  sections.forEach((s) => {
    index[s.id] = {};
    s.groups.forEach((g) => g.metrics.forEach((mt) => { index[s.id][mt.id] = { mt, g }; }));
  });
  const lookupFor = (s) => Object.fromEntries(Object.entries(index[s.id]).map(([k, v]) => [k, v.mt]));

  /* ---------- Economy: one nav entry, regions as sub-pages ---------- */
  const REGION_ORDER = ['us', 'br', 'eu'];
  const regions = sections.filter((s) => s.parent === 'economy').sort((a, b) => REGION_ORDER.indexOf(a.id) - REGION_ORDER.indexOf(b.id));
  const ECON = { id: 'economy', num: '01', title: 'Economy', short: 'Economy', status: 'active', groups: [] };
  const navSections = [ECON, ...sections.filter((s) => !s.parent)].sort((a, b) => a.num.localeCompare(b.num));
  const navOf = (sec) => (sec.parent === 'economy' ? ECON : sec);
  const hrefOf = (sec) => (sec.parent === 'economy' ? `#/economy/${sec.id}` : `#/${sec.id}`);
  MUNDO.economyRegions = regions;

  let current = regions[0] || sections[0];
  // Section 04 view state: selected region and performance tab
  const view = { region: 'americas', ptab: 'brazil' };
  const render = (sec) => ui.sectionPage(sec, lookupFor(sec), view);

  /* ---------- Navigation ---------- */
  function renderNav() {
    const active = navOf(current);
    const sub = (s) => {
      if (s !== active) return '';
      if (s === ECON) {
        return `<div class="nav-sub">${regions.map((r) => `<a class="${r === current ? 'on' : ''}" href="#/economy/${r.id}">${ui.esc(r.region)}</a>`
          + (r === current ? r.groups.map((g) => `<a class="nav-sub2" href="#/economy/${r.id}/${g.id}">${ui.esc(g.title)}</a>`).join('') : '')).join('')}</div>`;
      }
      return `<div class="nav-sub">${s.groups.map((g) => `<a href="#/${s.id}/${g.id}">${ui.esc(g.title)}</a>`).join('')}</div>`;
    };
    el.sidebar.innerHTML = `
      <div class="nav-label">Sections</div>
      ${navSections.map((s) => `
        <a class="nav-item ${s === active ? 'active' : ''}" href="${s === ECON ? '#/economy' : '#/' + s.id}">
          <span class="nav-num">${s.num}</span>
          <span class="nav-title">${ui.esc(s.title)}</span>
          ${s.status === 'active' ? '<span class="nav-dot"></span>' : ''}
        </a>
        ${sub(s)}
      `).join('')}
      <div class="nav-foot">${DATA ? 'Live: 01 Economy (US · Brazil · Europe) · 02 Flows · 03 Assets<br><span class="muted">FRED · BCB · IBGE · Tesouro · end of day</span>' : 'No data loaded<br><span class="muted">Run npm run fetch</span>'}</div>`;

    el.tabbar.innerHTML = navSections.map((s) => `
      <a class="tab ${s === active ? 'active' : ''}" href="${s === ECON ? '#/economy' : '#/' + s.id}">
        <span class="nav-num">${s.num}</span><span>${ui.esc(s.short)}</span>
      </a>`).join('');
    const activeTab = el.tabbar.querySelector('.active');
    if (activeTab) activeTab.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  function renderStatus() {
    let total = 0, live = 0;
    sections.forEach((s) => s.groups.forEach((g) => g.metrics.forEach((mt) => { total++; if (mt.value != null) live++; })));
    el.status.innerHTML = `
      <span>MUNDO v0.1</span>
      <span>${navSections.length} sections · ${total} metrics tracked</span>
      <span class="${live ? '' : 'amber'}">${live} / ${total} connected</span>
      <span class="sb-right muted">${DATA ? `Source: ${ui.esc(DATA.source)} · end-of-day · — = not connected yet` : 'No data loaded'}</span>`;
  }

  /* ---------- Routing ---------- */
  function route() {
    let [, sid, a, b] = (location.hash || '#/economy').split('/');
    if (regions.some((r) => r.id === sid)) { b = a; a = sid; sid = 'economy'; }      // old links: #/us, #/us/rates
    let sec, gid;
    if (sid === 'economy' || !sid) {
      sec = regions.find((r) => r.id === a) || regions[0];
      gid = regions.some((r) => r.id === a) ? b : a;
    } else {
      sec = sections.find((s) => s.id === sid && !s.parent) || regions[0];
      gid = a;
    }
    const changed = sec !== current || !el.main.innerHTML;
    current = sec;
    // Section 04: sidebar links pick the performance tab
    if (sec.layout === 'markets' && gid && sec.groups.some((g) => g.id === gid) && view.ptab !== gid) {
      view.ptab = gid;
      if (!changed) el.main.innerHTML = render(sec);
    }
    if (changed) {
      el.main.innerHTML = render(sec);
      renderNav();
      document.title = `MUNDO · ${sec.title}`;
    }
    closeSidebar();
    const target = gid && (document.getElementById(`g-${sec.id}-${gid}`) || (sec.layout === 'markets' && document.getElementById('perf')));
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else if (changed) el.main.scrollTo(0, 0);
  }

  /* ---------- Drawer ---------- */
  // Chart period chosen by the user; kept while the page is open (default 1Y)
  const chartState = { range: ui.DEFAULT_RANGE, mt: null, geom: null };

  function openDrawer(id) {
    const hit = index[current.id][id];
    if (!hit) return;
    const { html, geom } = ui.drawer(hit.mt, current, hit.g, chartState.range);
    el.drawer.innerHTML = html;
    Object.assign(chartState, { mt: hit.mt, geom });
    el.drawer.classList.add('open'); el.scrim.classList.add('on');
    el.drawer.setAttribute('aria-hidden', 'false');
  }

  function setRange(key) {
    chartState.range = key;
    const box = document.getElementById('drawerChart');
    if (!box || !chartState.mt) return;
    const { html, geom } = ui.drawerChart(chartState.mt, key);
    box.innerHTML = html;
    chartState.geom = geom;
  }

  // Hover / touch readout: nearest point to the pointer
  function hover(e) {
    const svg = e.target.closest && e.target.closest('svg.chart-hover');
    const g = chartState.geom;
    if (!svg || !g) return;
    const rect = svg.getBoundingClientRect();
    const vx = ((e.clientX - rect.left) / rect.width) * g.W;
    let lo = 0, hi = g.pts.length - 1;                       // binary search on x
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (g.pts[mid][0] < vx) lo = mid; else hi = mid; }
    const i = Math.abs(g.pts[lo][0] - vx) <= Math.abs(g.pts[hi][0] - vx) ? lo : hi;
    const [px, py] = g.pts[i];
    const grp = svg.querySelector('.hov'), line = grp.querySelector('line'), dot = grp.querySelector('circle');
    grp.style.display = '';
    line.setAttribute('x1', px); line.setAttribute('x2', px);
    dot.setAttribute('cx', px); dot.setAttribute('cy', py);
    const tip = svg.parentElement.querySelector('.hov-tip');
    tip.hidden = false;
    tip.innerHTML = ui.hoverText(g, i);
    const pct = (px / g.W) * 100;
    tip.style.left = pct > 60 ? '' : `calc(${pct}% + 8px)`;
    tip.style.right = pct > 60 ? `calc(${100 - pct}% + 8px)` : '';
  }
  function hoverEnd(e) {
    const svg = e.target.closest && e.target.closest('svg.chart-hover');
    if (!svg) return;
    svg.querySelector('.hov').style.display = 'none';
    svg.parentElement.querySelector('.hov-tip').hidden = true;
  }
  el.drawer.addEventListener('pointermove', hover);
  el.drawer.addEventListener('pointerdown', hover);
  el.drawer.addEventListener('pointerout', hoverEnd);
  function closeDrawer() {
    el.drawer.classList.remove('open'); el.scrim.classList.remove('on');
    el.drawer.setAttribute('aria-hidden', 'true');
  }

  /* ---------- Swipe down to close (mobile bottom sheet) ---------- */
  // Drag starts on the header/handle, or anywhere when the sheet is scrolled to the top
  // (except on the chart, where dragging moves the hover readout).
  let drag = null;
  const isSheet = () => window.matchMedia('(max-width: 760px)').matches && el.drawer.classList.contains('open');
  el.drawer.addEventListener('touchstart', (e) => {
    if (!isSheet() || e.touches.length !== 1) return;
    const onHead = !!e.target.closest('.drawer-head');
    if (!onHead && (el.drawer.scrollTop > 0 || e.target.closest('svg.chart-hover, .rng'))) return;
    drag = { y0: e.touches[0].clientY, t0: Date.now(), dy: 0, onHead };
  }, { passive: true });
  el.drawer.addEventListener('touchmove', (e) => {
    if (!drag) return;
    const dy = e.touches[0].clientY - drag.y0;
    if (dy <= 0 && !drag.dy) { drag = null; return; }            // swiping up = normal scrolling
    if (e.cancelable) e.preventDefault();                          // stop the page from scrolling while dragging
    drag.dy = Math.max(0, dy);
    el.drawer.style.transition = 'none';
    el.drawer.style.transform = `translateY(${drag.dy}px)`;
    el.scrim.style.opacity = String(Math.max(0, 1 - drag.dy / 400));
  }, { passive: false });
  el.drawer.addEventListener('touchend', () => {
    if (!drag) return;
    const { dy, t0 } = drag; drag = null;
    const fast = dy / Math.max(1, Date.now() - t0) > 0.6;           // quick flick
    el.drawer.style.transition = '';
    el.scrim.style.opacity = '';
    if (dy > 120 || (fast && dy > 40)) {
      el.drawer.style.transform = 'translateY(100%)';
      closeDrawer();
      setTimeout(() => { el.drawer.style.transform = ''; }, 250);
    } else {
      el.drawer.style.transform = '';                             // snap back
    }
  });

  /* ---------- Mobile sidebar ---------- */
  function closeSidebar() { el.sidebar.classList.remove('open'); if (!el.drawer.classList.contains('open')) el.scrim.classList.remove('on'); }
  el.menu.addEventListener('click', () => { el.sidebar.classList.toggle('open'); el.scrim.classList.toggle('on', el.sidebar.classList.contains('open')); });

  /* ---------- Events ---------- */
  el.main.addEventListener('click', (e) => {
    // Section 04 controls: region selector and performance tabs (re-render, keep scroll)
    // "Show N more indicators" under a table
    const kmore = e.target.closest('[data-kmore]');
    if (kmore) {
      const th = kmore.closest('.ktheme');
      const open = th.classList.toggle('open');
      const n = th.querySelectorAll('.kmore-tiles .kpi').length;
      kmore.textContent = open ? 'fewer ▴' : `+${n} more ▾`;
      return;
    }
    const more = e.target.closest('[data-more]');
    if (more) {
      const p = more.closest('.panel');
      const open = p.classList.toggle('show-more');
      const n = p.querySelectorAll('.more-row').length;
      const word = p.classList.contains('cal') ? 'release' : 'indicator';
      more.textContent = open ? 'Show fewer ▴' : `Show ${n} more ${word}${n > 1 ? 's' : ''} ▾`;
      return;
    }
    const econ = e.target.closest('[data-econ]');
    if (econ) { location.hash = `#/economy/${econ.dataset.econ}`; return; }
    const ctl = e.target.closest('[data-region],[data-ptab]');
    if (ctl) {
      if (ctl.dataset.region) view.region = ctl.dataset.region;
      if (ctl.dataset.ptab) view.ptab = ctl.dataset.ptab;
      const y = el.main.scrollTop;
      el.main.innerHTML = render(current);
      el.main.scrollTop = y;
      return;
    }
    const t = e.target.closest('[data-metric]');
    if (!t || e.target.closest('a[target="_blank"]')) return;
    e.preventDefault();
    openDrawer(t.dataset.metric);
  });
  el.drawer.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) return closeDrawer();
    const r = e.target.closest('[data-range]');
    if (r) setRange(r.dataset.range);
  });
  el.scrim.addEventListener('click', () => { closeDrawer(); closeSidebar(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeDrawer(); closeSidebar(); }
  });
  window.addEventListener('hashchange', route);

  /* ---------- Clock ---------- */
  function tick() {
    const d = new Date();
    const date = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: '2-digit', year: 'numeric' });
    const time = d.toLocaleTimeString('en-US', { hour12: false });
    const ny = d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', timeZone: 'America/New_York' });
    el.clock.innerHTML = `${date} <b>${time}</b> <span class="muted">NY ${ny}</span>`;
  }
  tick(); setInterval(tick, 1000);

  renderStatus();
  el.main.innerHTML = '';
  route();
})();
