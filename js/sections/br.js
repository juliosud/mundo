/* ============================================================
   01 · ECONOMY › BRAZIL: metric registry
   ------------------------------------------------------------
   Official sources only:
     bcb:     { code, transform }  Banco Central do Brasil SGS API
              transform: 'pch' % vs previous period · 'pc1' % vs a year earlier
     tesouro: { type, years }      Tesouro Nacional open data (see assets.js)
   Same record shape as us.js. Values are filled at runtime from data/br.js.
   ============================================================ */
window.MUNDO = window.MUNDO || {};
MUNDO.sections = MUNDO.sections || [];

(function () {
  const m = (def) => Object.assign({ value: null, previous: null, period: null, history: null, dp: 2 },
    def, { explain: def.what ? { what: def.what, read: def.read } : null });
  const TD = 'Tesouro Direto morning rate · daily';

  MUNDO.sections.push({
    id: 'br',
    parent: 'economy',
    region: 'Brazil',
    num: '01',
    title: 'Economy · Brazil',
    short: 'Brazil',
    status: 'active',
    summary: ['ibcbr_mom', 'ipca12', 'br_unemp', 'selic', 'pre1y', 'br10', 'usdbrl', 'gross_debt'],
    groups: [
      {
        id: 'growth', title: 'Economic Growth',
        metrics: [
          m({ id: 'ibcbr_mom', name: 'IBC-Br Activity (SA)', short: 'IBC-Br', unit: '% MoM', freq: 'Monthly', source: 'Banco Central do Brasil', series: 'SGS 24364',
              bcb: { code: 24364, transform: 'pch' }, dp: 2, ref: 0,
              benchmark: 'Trailing 12-month average',
              what: 'The Banco Central\'s monthly economic activity index, seasonally adjusted: a monthly proxy for GDP.',
              read: 'Positive = activity grew vs. the previous month. Volatile month to month, so watch the 3-month trend.' }),
          m({ id: 'ibcbr_yoy', name: 'IBC-Br Activity (YoY)', unit: '% YoY', freq: 'Monthly', source: 'Banco Central do Brasil', series: 'SGS 24363',
              bcb: { code: 24363, transform: 'pc1' }, dp: 2, ref: 0,
              benchmark: 'Long-run potential growth',
              what: 'The same activity index without seasonal adjustment, compared with the same month a year earlier.',
              read: 'The cleanest read of the growth pace over the last year.' }),
        ],
      },
      {
        id: 'inflation', title: 'Inflation',
        metrics: [
          m({ id: 'ipca12', name: 'IPCA Inflation (12 months)', short: 'IPCA 12m', unit: '% 12m', freq: 'Monthly', source: 'IBGE via Banco Central do Brasil', series: 'SGS 13522',
              bcb: { code: 13522 }, dp: 2, ref: 3,
              benchmark: '3% target (tolerance 1.5–4.5%)',
              what: 'Official consumer inflation (IPCA, measured by IBGE) over the last 12 months.',
              read: 'The Banco Central targets 3% continuously, with a 1.5–4.5% tolerance band. Above target keeps the Copom tight (high Selic).' }),
          m({ id: 'ipca_m', name: 'IPCA (month)', unit: '% MoM', freq: 'Monthly', source: 'IBGE via Banco Central do Brasil', series: 'SGS 433',
              bcb: { code: 433 }, dp: 2,
              benchmark: '≈0.25% per month = 3% a year',
              what: 'Consumer price change in the month.',
              read: 'About 0.25% a month is consistent with the 3% target. Monthly prints swing with food, fuel and administered prices.' }),
          m({ id: 'ipca_core', name: 'IPCA Core (trimmed mean)', unit: '% MoM', freq: 'Monthly', source: 'Banco Central do Brasil', series: 'SGS 4466',
              bcb: { code: 4466 }, dp: 2,
              benchmark: '≈0.25% per month = 3% a year',
              what: 'Core inflation: trimmed-mean IPCA with smoothing, which removes the most extreme price changes.',
              read: 'The underlying trend the Copom watches. Sticky core inflation delays rate cuts.' }),
        ],
      },
      {
        id: 'employment', title: 'Employment',
        metrics: [
          m({ id: 'br_unemp', name: 'Unemployment Rate (PNAD)', short: 'Unemp.', unit: '%', freq: 'Monthly', source: 'IBGE (PNAD Contínua) via Banco Central do Brasil', series: 'SGS 24369',
              bcb: { code: 24369 }, dp: 1,
              benchmark: 'Pre-pandemic level',
              what: 'Unemployment rate from IBGE\'s continuous household survey (rolling 3-month periods).',
              read: 'Low unemployment supports consumption but can push up services inflation and wages.' }),
        ],
      },
      {
        id: 'rates', title: 'Interest Rates & Currency',
        metrics: [
          m({ id: 'selic', name: 'Selic Target', short: 'Selic', unit: '% p.a.', freq: 'Daily', source: 'Banco Central do Brasil (Copom)', series: 'SGS 432',
              bcb: { code: 432 }, dp: 2,
              benchmark: 'Real rate vs. IPCA expectations',
              what: 'The Copom\'s policy rate target.',
              read: 'Compare with 12-month IPCA: the gap is the real policy rate, a measure of how restrictive policy is.' }),
          m({ id: 'pre1y', name: 'Fixed-rate ~1Y (LTN)', short: 'Pré ~1Y', unit: '% p.a.', freq: 'Daily', dataType: TD, source: 'Tesouro Nacional (Tesouro Direto)',
              tesouro: { type: 'Tesouro Prefixado', years: 1 },
              benchmark: 'vs. Selic target (hikes or cuts priced)',
              what: 'Yield on the fixed-rate Tesouro bond nearest 1 year: a public stand-in for short DI futures.',
              read: 'Above Selic = the market prices hikes over the next year. Below = cuts.' }),
          m({ id: 'br10', name: 'Brazil 10Y (NTN-F)', short: 'Brazil 10Y', unit: '% p.a.', freq: 'Daily', dataType: TD, source: 'Tesouro Nacional (Tesouro Direto)',
              tesouro: { type: 'Tesouro Prefixado com Juros Semestrais', years: 10 },
              benchmark: 'vs. UST 10Y (Brazil premium)',
              what: 'Nominal yield on the fixed-rate government bond nearest 10 years.',
              read: 'Brazil\'s long-term borrowing cost: driven by fiscal credibility, inflation expectations and global rates.' }),
          m({ id: 'br10real', name: 'Brazil Real 10Y (NTN-B)', short: 'Real 10Y', unit: '% + IPCA', freq: 'Daily', dataType: TD, source: 'Tesouro Nacional (Tesouro Direto)',
              tesouro: { type: 'Tesouro IPCA+ com Juros Semestrais', years: 10 },
              benchmark: 'Nominal 10Y minus real 10Y ≈ implied inflation',
              what: 'Real yield (above IPCA) on the inflation-linked bond nearest 10 years.',
              read: 'High real yields mean tight financial conditions and a large fiscal risk premium.' }),
          m({ id: 'usdbrl', name: 'USD/BRL (PTAX)', short: 'USD/BRL', unit: 'BRL per USD', freq: 'Daily', dp: 4, source: 'Banco Central do Brasil (PTAX)', series: 'SGS 10813',
              bcb: { code: 10813 },
              benchmark: '12-month range',
              what: 'Official BCB reference exchange rate: reais per dollar.',
              read: 'Up = real weaker. Feeds imported inflation and affects companies with dollar debt.' }),
        ],
      },
      {
        id: 'fiscal', title: 'Fiscal',
        metrics: [
          m({ id: 'primary12', name: 'Primary Result, 12m (% GDP, + = deficit)', short: 'Primary deficit', unit: '% GDP', freq: 'Monthly', source: 'Banco Central do Brasil (NFSP)', series: 'SGS 5793',
              bcb: { code: 5793 }, dp: 2, ref: 0,
              benchmark: 'Fiscal framework target',
              what: 'Consolidated public sector primary result over the last 12 months, as % of GDP. In the BCB\'s NFSP convention, a positive number is a DEFICIT and a negative number a surplus.',
              read: 'The primary result excludes interest. Moving toward surplus (lower or negative values) is needed to stabilise debt.' }),
          m({ id: 'gross_debt', name: 'Gross Government Debt (% GDP)', short: 'Gross Debt', unit: '% GDP', freq: 'Monthly', source: 'Banco Central do Brasil', series: 'SGS 13762',
              bcb: { code: 13762 }, dp: 1,
              benchmark: 'Emerging-market peers',
              what: 'General government gross debt as % of GDP (methodology from 2008).',
              read: 'High and rising debt raises the risk premium in long yields and the real.' }),
        ],
      },
    ],
  });
})();
