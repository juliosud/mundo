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
      gdp: 'up', philly_mfg: 'up', empire_mfg: 'up', philly_svc: 'up', dallas_svc: 'up', retail: 'up', ip: 'up', pce_real: 'up',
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

  const THEMES = {
    us: [
      { title: 'Growth', ids: ['gdp', 'philly_mfg'] },
      { title: 'Labor', ids: ['unrate', 'nfp'] },
      { title: 'Inflation', ids: ['core_pce', 'cpi'] },
      { title: 'Policy', ids: ['ff_target', 'ust2'] },
      { title: 'Markets', ids: ['ust10', 's2s10', 'real10'] },
    ],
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
    if (THEMES[s.id]) s.summary = THEMES[s.id];
    const tone = TONE[s.id];
    if (!tone) return;
    s.groups.forEach((g) => g.metrics.forEach((mt) => {
      const t = tone[mt.id] || 'neutral';
      if (Array.isArray(t)) { mt.good = t[0]; mt.target = t[1]; } else mt.good = t;
    }));
  });
})();
