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
      br_gdp: 'up', br_gdp_yoy: 'up', ibcbr_mom: 'up', ibcbr_yoy: 'up', br_services: 'up', br_ip: 'up', br_retail: 'up',
      br_unemp: 'down', caged: 'up', br_wage: 'neutral', br_employed: 'up',   // real wages: good for households, bad for services inflation
      ipca12: ['target', 3], ipca_core12: ['target', 3], ipca_serv12: ['target', 3],
      ipca_m: ['target', 0.25], ipca15: ['target', 0.25], ipca_core: ['target', 0.25],
      selic: 'neutral', focus_ipca12: ['target', 3], real_rate: 'neutral', selic_eff: 'neutral', focus_selic0: 'neutral', focus_selic1: 'neutral',
      primary12: 'down', nominal12: 'down',   // NFSP convention: + = deficit, so falling is better
      gross_debt: 'down', net_debt: 'down',
      pre1y: 'neutral', br10: 'neutral', br10real: 'neutral', usdbrl: 'neutral', credit_yoy: 'neutral', default_pf: 'down', di_fut: 'neutral',
      ca_gdp: 'up', br_fdi: 'up', trade12: 'up', br_reserves: 'up',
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
    br: [
      { id: 'growth', title: 'Economic Growth', q: 'How fast is the economy expanding?',
        core: ['br_gdp', 'ibcbr_mom', 'br_services'], more: ['br_gdp_yoy', 'ibcbr_yoy', 'br_ip', 'br_retail'] },
      { id: 'labor', title: 'Labor Market', q: 'Is the economy creating jobs, and are wages rising?',
        core: ['br_unemp', 'caged', 'br_wage'], more: ['br_employed'] },
      { id: 'inflation', title: 'Inflation', q: 'Is inflation converging to the 3% target?',
        core: ['ipca12', 'ipca_core12', 'ipca_serv12'], more: ['ipca_m', 'ipca15', 'ipca_core'] },
      { id: 'policy', title: 'Monetary Policy', q: 'What is the Banco Central doing, and what does the market expect?',
        core: ['selic', 'focus_ipca12', 'real_rate'], more: ['selic_eff', 'focus_selic0', 'focus_selic1'] },
      { id: 'fiscal', title: 'Fiscal', q: 'Is public debt under control?',
        core: ['primary12', 'gross_debt'], more: ['nominal12', 'net_debt'] },
      { id: 'financial', title: 'Financial Conditions', q: 'How expensive is money, and how is the real?',
        core: ['pre1y', 'br10real', 'usdbrl'], more: ['br10', 'credit_yoy', 'default_pf', 'di_fut'] },
      { id: 'external', title: 'External Sector', q: 'Can Brazil finance itself abroad?',
        core: ['ca_gdp', 'br_fdi'], more: ['trade12', 'br_reserves'] },
    ],
  };

  const THEMES = {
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
      s.summary = layout.map((L) => ({ id: L.id, title: L.title, q: L.q, ids: L.core, more: L.more }));
    } else if (THEMES[s.id]) s.summary = THEMES[s.id];
    const tone = TONE[s.id];
    if (!tone) return;
    s.groups.forEach((g) => g.metrics.forEach((mt) => {
      const t = tone[mt.id] || 'neutral';
      if (Array.isArray(t)) { mt.good = t[0]; mt.target = t[1]; } else mt.good = t;
    }));
  });
})();
