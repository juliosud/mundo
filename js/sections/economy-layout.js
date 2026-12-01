/* ============================================================
   01 · ECONOMY: how the pages read
   ------------------------------------------------------------
   1. TONE: what counts as "good" for each indicator, so colors
      mean good (green) / bad (red) for the economy, not up/down.
        'up'     → rising is good (GDP, activity, payrolls)
        'down'   → falling is good (unemployment, claims, deficits)
        'target' → moving toward `target` is good (inflation)
        'neutral'→ neither (policy rates, yields, FX): no color
   2. THEMES: the top indicator strip, grouped in a line of
      reasoning: Growth → Labor → Inflation → Policy → Markets.
   Edit here to change a judgment; no other file needs to change.
   ============================================================ */
window.MUNDO = window.MUNDO || {};

(function () {
  const TONE = {
    us: {
      gdp: 'up', ism_mfg: 'up', ism_svc: 'up', core_pce_3m: ['target', 2], philly_mfg: 'up', empire_mfg: 'up', philly_svc: 'up', dallas_svc: 'up', retail: 'up', ip: 'up', pce_real: 'up',
      cpi: ['target', 2], core_cpi: ['target', 2], pce: ['target', 2], core_pce: ['target', 2], be5: ['target', 2], umich1y: 'down',
      nfp: 'up', unrate: 'down', lfpr: 'up', ahe: 'neutral', icsa: 'down', ccsa: 'down', jolts: 'neutral',
      ff_target: 'neutral', effr: 'neutral', ust2: 'neutral', ust5: 'neutral', ust10: 'neutral', ust30: 'neutral',
      s2s10: 'neutral', s3m10: 'neutral', real10: 'neutral',
    },
    br: {
      ibcbr_mom: 'up', ibcbr_yoy: 'up',
      ipca12: ['target', 3], ipca_m: ['target', 0.25], ipca_core: ['target', 0.25],
      br_unemp: 'down',
      selic: 'neutral', pre1y: 'neutral', br10: 'neutral', br10real: 'neutral', usdbrl: 'neutral',
      primary12: 'down',            // NFSP convention: + = deficit, so falling is better
      gross_debt: 'down',
    },
    eu: {
      ea_gdp: 'up', ea_hicp: ['target', 2], ea_core: ['target', 2], ea_unemp: 'down',
      ecb_dfr: 'neutral', bund10: 'neutral', eurusd: 'neutral',
    },
  };

  // 3. LAYOUT (US): the page sections, in a line of reasoning. `core` indicators are shown;
  //    `more` appear under "Show more". The top strip shows the core of each section.
  const LAYOUT = {
    us: [
      { id: 'growth', title: 'Economic Growth', q: 'How fast is the economy expanding?',
        core: ['gdp', 'pce_real', 'ism_mfg', 'ism_svc'], more: ['philly_mfg', 'empire_mfg', 'philly_svc', 'dallas_svc', 'retail', 'ip'] },
      { id: 'labor', title: 'Labor Market', q: 'Is the economy creating or losing jobs?',
        core: ['nfp', 'unrate', 'icsa'], more: ['ccsa', 'lfpr', 'ahe', 'jolts'] },
      { id: 'inflation', title: 'Inflation', q: 'Is purchasing power deteriorating?',
        core: ['core_pce', 'core_cpi', 'core_pce_3m'], more: ['pce', 'cpi', 'be5', 'umich1y'] },
      { id: 'policy', title: 'Monetary Policy', q: 'What is the Federal Reserve doing?',
        core: ['ff_target', 'ust2'], more: ['effr'] },
      { id: 'conditions', title: 'Financial Conditions', q: 'How expensive and accessible is capital?',
        core: ['ust10', 'real10', 's2s10'], more: ['ust5', 'ust30', 's3m10'] },
    ],
  };

  const THEMES = {
    br: [
      { title: 'Growth', ids: ['ibcbr_yoy', 'ibcbr_mom'] },
      { title: 'Labor', ids: ['br_unemp'] },
      { title: 'Inflation', ids: ['ipca12', 'ipca_core'] },
      { title: 'Policy', ids: ['selic', 'pre1y'] },
      { title: 'Markets & FX', ids: ['br10', 'usdbrl'] },
      { title: 'Fiscal', ids: ['primary12', 'gross_debt'] },
    ],
    eu: [
      { title: 'Growth', ids: ['ea_gdp'] },
      { title: 'Labor', ids: ['ea_unemp'] },
      { title: 'Inflation', ids: ['ea_hicp', 'ea_core'] },
      { title: 'Policy', ids: ['ecb_dfr'] },
      { title: 'Markets', ids: ['bund10', 'eurusd'] },
    ],
  };

  (MUNDO.sections || []).forEach((s) => {
    const layout = LAYOUT[s.id];
    if (layout) {
      const byId = {};
      s.groups.forEach((g) => g.metrics.forEach((mt) => { byId[mt.id] = mt; }));
      s.groups = layout.map((L) => ({
        id: L.id, title: L.title, question: L.q,
        metrics: [...L.core.map((id) => Object.assign(byId[id], { core: true })), ...L.more.map((id) => byId[id])].filter(Boolean),
      }));
      s.summary = layout.map((L) => ({ title: L.title, q: L.q, ids: L.core }));
    } else if (THEMES[s.id]) s.summary = THEMES[s.id];
    const tone = TONE[s.id];
    if (!tone) return;
    s.groups.forEach((g) => g.metrics.forEach((mt) => {
      const t = tone[mt.id] || 'neutral';
      if (Array.isArray(t)) { mt.good = t[0]; mt.target = t[1]; } else mt.good = t;
    }));
  });
})();
