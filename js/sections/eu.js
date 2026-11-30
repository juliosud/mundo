/* ============================================================
   01 · ECONOMY › EUROPE (euro area): metric registry
   ------------------------------------------------------------
   Official sources only (FRED; EUR/USD from BCB PTAX).
   Values are filled at runtime from data/eu.js.
   ============================================================ */
window.MUNDO = window.MUNDO || {};
MUNDO.sections = MUNDO.sections || [];

(function () {
  const m = (def) => Object.assign({ value: null, previous: null, period: null, history: null, dp: 2 },
    def, { explain: def.what ? { what: def.what, read: def.read } : null });

  MUNDO.sections.push({
    id: 'eu',
    parent: 'economy',
    region: 'Europe',
    num: '01',
    title: 'Economy · Europe',
    short: 'Europe',
    status: 'active',
    summary: ['ea_gdp', 'ea_hicp', 'ea_core', 'ecb_dfr', 'bund10', 'eurusd'],
    groups: [
      {
        id: 'growth', title: 'Economic Growth',
        metrics: [
          m({ id: 'ea_gdp', name: 'Euro Area Real GDP', short: 'EA GDP', unit: '% QoQ', freq: 'Quarterly', source: 'Eurostat via FRED', series: 'CLVMNACSCAB1GQEA19',
              fred: { id: 'CLVMNACSCAB1GQEA19', units: 'pch' }, dp: 1, ref: 0,
              benchmark: 'Long-run trend growth',
              what: 'Euro-area real GDP growth vs. the previous quarter (not annualised, unlike US GDP).',
              read: 'Multiply by about 4 to compare with US annualised GDP. Two negative quarters is the common recession shorthand.' }),
        ],
      },
      {
        id: 'inflation', title: 'Inflation',
        metrics: [
          m({ id: 'ea_hicp', name: 'Euro Area HICP Inflation', short: 'HICP', unit: '% YoY', freq: 'Monthly', source: 'Eurostat via FRED', series: 'CP0000EZ19M086NEST',
              fred: { id: 'CP0000EZ19M086NEST', units: 'pc1' }, dp: 1, ref: 2,
              benchmark: '2% — ECB target',
              what: 'Harmonised consumer inflation for the euro area, year over year.',
              read: 'The ECB targets 2%. Energy prices swing the headline number.' }),
          m({ id: 'ea_core', name: 'Euro Area Core HICP', short: 'Core HICP', unit: '% YoY', freq: 'Monthly', source: 'Eurostat via FRED', series: '00XEFDEZ19M086NEST',
              fred: { id: '00XEFDEZ19M086NEST', units: 'pc1' }, dp: 1, ref: 2,
              benchmark: '2% — ECB target',
              what: 'HICP excluding energy, food, alcohol and tobacco, year over year.',
              read: 'The underlying trend the ECB watches. Driven mostly by services and wages.' }),
        ],
      },
      {
        id: 'employment', title: 'Employment',
        metrics: [
          m({ id: 'ea_unemp', name: 'Euro Area Unemployment Rate', short: 'Unemp.', unit: '%', freq: 'Monthly', source: 'Eurostat',
              benchmark: 'Record lows',
              what: 'Euro-area unemployment rate. The FRED copy stopped updating in 2023; it will come from Eurostat\'s official API in a later phase.',
              read: 'A tight labour market keeps services inflation sticky.' }),
        ],
      },
      {
        id: 'rates', title: 'Interest Rates & Currency',
        metrics: [
          m({ id: 'ecb_dfr', name: 'ECB Deposit Facility Rate', short: 'ECB DFR', unit: '%', freq: 'Daily', source: 'ECB via FRED', series: 'ECBDFR',
              fred: { id: 'ECBDFR', units: 'lin' },
              benchmark: 'Neutral rate estimate',
              what: 'The ECB\'s main policy rate: what banks earn on overnight deposits with the ECB.',
              read: 'Compare with the Fed Funds rate: the US–euro rate gap is a key driver of EUR/USD.' }),
          m({ id: 'bund10', name: 'German Bund 10Y', short: 'Bund 10Y', unit: '%', freq: 'Monthly', source: 'OECD via FRED', series: 'IRLTLT01DEM156N',
              fred: { id: 'IRLTLT01DEM156N', units: 'lin' },
              benchmark: 'vs. UST 10Y',
              what: 'German 10-year government yield, the euro-area benchmark (monthly average).',
              read: 'Reflects ECB policy expectations and euro-area growth and inflation.' }),
          m({ id: 'eurusd', name: 'EUR/USD (PTAX)', short: 'EUR/USD', unit: 'USD per EUR', freq: 'Daily', dp: 4, source: 'Banco Central do Brasil (PTAX)', series: 'DEXUSEU',
              ptax: 'EUR', fred: { id: 'DEXUSEU', units: 'lin' },
              benchmark: '12-month range',
              what: 'How many dollars one euro buys (BCB daily PTAX fixing).',
              read: 'Up = euro stronger. Driven by the US–euro growth and rate gap.' }),
        ],
      },
    ],
  });
})();
