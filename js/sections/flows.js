/* ============================================================
   02 · CAPITAL FLOWS: where money is moving (US ↔ Brazil lens)
   ------------------------------------------------------------
   Official sources only:
     bcb:  { code, transform, scale }  Banco Central do Brasil SGS (balance of payments, reserves)
           transform 'sum12' = rolling 12-month sum
     fred: { id, units, scale }        FRED (Fed custody holdings, Treasury ownership, money funds)
   No source → "Not connected" (to be sourced later: FX flow, B3 flows, TIC by country,
   global fund flows from EPFR / IIF, which are paid).
   good: 'up' | 'down' | 'neutral' → colors mean good / bad (for Brazil where relevant)
   ============================================================ */
window.MUNDO = window.MUNDO || {};
MUNDO.sections = MUNDO.sections || [];

(function () {
  const m = (def) => Object.assign({ value: null, previous: null, period: null, history: null, dp: 1, good: 'neutral' },
    def, { explain: def.what ? { what: def.what, read: def.read } : null });
  const BOP = 'Banco Central do Brasil (balance of payments)';

  MUNDO.sections.push({
    id: 'flows',
    num: '02',
    title: 'Capital Flows',
    short: 'Capital Flows',
    status: 'active',
    question: 'Where is capital flowing?',
    summary: [
      { title: 'Into Brazil', ids: ['fdi_12m', 'port_12m'] },
      { title: 'Brazil markets', ids: ['port_eq', 'port_debt'] },
      { title: 'Buffers', ids: ['reserves'] },
      { title: 'US Treasuries', ids: ['custody', 'foreign_debt'] },
      { title: 'Cash', ids: ['mmf_retail'] },
    ],
    groups: [
      {
        id: 'brazil', title: 'Foreign Money Into Brazil',
        metrics: [
          m({ id: 'fdi_12m', name: 'Foreign Direct Investment, 12m sum', short: 'FDI 12m', unit: 'US$ bn', freq: 'Monthly', source: BOP, series: 'SGS 22885',
              bcb: { code: 22885, transform: 'sum12', scale: 0.001 }, good: 'up',
              benchmark: 'Current-account deficit (financing need)',
              what: 'Net foreign direct investment into Brazil (companies building or buying businesses), summed over the last 12 months.',
              read: 'Long-term, sticky money. When FDI covers the current-account deficit, Brazil\'s external position is considered comfortable.' }),
          m({ id: 'fdi_m', name: 'Foreign Direct Investment (month)', unit: 'US$ bn', freq: 'Monthly', source: BOP, series: 'SGS 22885',
              bcb: { code: 22885, scale: 0.001 }, good: 'up', ref: 0,
              benchmark: 'Trailing 12-month average',
              what: 'Net FDI into Brazil in the month.',
              read: 'Lumpy month to month (single large deals), so read it together with the 12-month sum.' }),
          m({ id: 'port_12m', name: 'Foreign Portfolio Investment, 12m sum', short: 'Portfolio 12m', unit: 'US$ bn', freq: 'Monthly', source: BOP, series: 'SGS 22924',
              bcb: { code: 22924, transform: 'sum12', scale: 0.001 }, good: 'up',
              benchmark: '0 = no net foreign buying',
              what: 'Net foreign purchases of Brazilian stocks, bonds and funds over the last 12 months.',
              read: 'Fast, sentiment-driven money. Positive = foreigners net buyers of Brazilian assets. Reverses quickly in global risk-off.' }),
          m({ id: 'port_eq', name: 'Portfolio: Equities (month)', short: 'Equities', unit: 'US$ bn', freq: 'Monthly', source: BOP, series: 'SGS 22927',
              bcb: { code: 22927, scale: 0.001 }, good: 'up', ref: 0,
              benchmark: '0 = no net foreign buying',
              what: 'Net foreign purchases of Brazilian shares in the month (balance of payments).',
              read: 'Positive = foreigners bought Brazilian stocks. Often moves with the Ibovespa and the real.' }),
          m({ id: 'port_debt', name: 'Portfolio: Debt Securities (month)', short: 'Debt', unit: 'US$ bn', freq: 'Monthly', source: BOP, series: 'SGS 22939',
              bcb: { code: 22939, scale: 0.001 }, good: 'up', ref: 0,
              benchmark: '0 = no net foreign buying',
              what: 'Net foreign purchases of Brazilian bonds (local and external) in the month.',
              read: 'Positive = foreigners buying Brazilian debt, often attracted by the high Selic (carry).' }),
          m({ id: 'port_funds', name: 'Portfolio: Investment Funds (month)', unit: 'US$ bn', freq: 'Monthly', source: BOP, series: 'SGS 22936',
              bcb: { code: 22936, scale: 0.001 }, good: 'up', ref: 0,
              benchmark: '0 = no net foreign buying',
              what: 'Net foreign purchases of Brazilian investment fund shares in the month.',
              read: 'Smaller component. Equities + debt + funds = total portfolio flow.' }),
          m({ id: 'reserves', name: 'International Reserves', short: 'Reserves', unit: 'US$ bn', freq: 'Daily', source: 'Banco Central do Brasil', series: 'SGS 13982',
              bcb: { code: 13982, scale: 0.001 }, good: 'up',
              benchmark: 'Short-term external debt',
              what: 'Brazil\'s international reserves (liquidity concept), held by the Banco Central.',
              read: 'Brazil\'s buffer against outflows. Falls when the BCB sells dollars to support the real.' }),
          m({ id: 'fx_flow', name: 'FX Flow (fluxo cambial): commercial & financial', unit: 'US$ bn', freq: 'Weekly', source: 'Banco Central do Brasil',
              what: 'Dollars contracted into and out of Brazil, split into trade (commercial) and investment (financial).',
              read: 'Not on the BCB\'s API: it is published in the weekly external-sector release. To be connected later.' }),
          m({ id: 'b3_foreign', name: 'B3 Foreign Investor Equity Flow', unit: 'R$ bn', freq: 'Daily', source: 'B3',
              what: 'Daily net buying of Brazilian stocks by foreign investors on B3.',
              read: 'The most timely Brazil flow signal. Published by B3, not through an official API. Terms to be checked.' }),
        ],
      },
      {
        id: 'us', title: 'Foreign Demand for US Treasuries',
        metrics: [
          m({ id: 'custody', name: 'Fed Custody Holdings for Foreign Official Accounts', short: 'Fed Custody', unit: 'US$ bn', freq: 'Weekly', source: 'Federal Reserve (H.4.1)', series: 'WMTSECL1',
              fred: { id: 'WMTSECL1', units: 'lin', scale: 0.001 }, dp: 0,
              benchmark: 'Trailing 12-month trend',
              what: 'US Treasuries held at the New York Fed on behalf of foreign central banks and official institutions (weekly).',
              read: 'Falling holdings can mean central banks are selling Treasuries, often to defend their own currencies.' }),
          m({ id: 'foreign_debt', name: 'Federal Debt Held by Foreign Investors', short: 'Foreign-held', unit: 'US$ bn', freq: 'Quarterly', source: 'US Treasury via FRED', series: 'FDHBFIN',
              fred: { id: 'FDHBFIN', units: 'lin' }, dp: 0,
              benchmark: 'Share of total federal debt',
              what: 'US federal debt owned by foreign and international investors (official and private).',
              read: 'How much of the US deficit is funded abroad. Slow-moving, but a long-term gauge of global appetite for Treasuries.' }),
          m({ id: 'tic_country', name: 'Treasury Holdings by Country (TIC): Japan, China, Brazil', unit: 'US$ bn', freq: 'Monthly', source: 'US Treasury (TIC)',
              what: 'Monthly US Treasury holdings of each foreign country, including Brazil (one of the largest holders).',
              read: 'Not connected yet: the Treasury moved the published file. To be connected later.' }),
        ],
      },
      {
        id: 'cash', title: 'Cash on the Sidelines',
        metrics: [
          m({ id: 'mmf_retail', name: 'Retail Money Market Fund Assets', short: 'Retail MMF', unit: 'US$ bn', freq: 'Weekly', source: 'ICI via FRED', series: 'WRMFNS',
              fred: { id: 'WRMFNS', units: 'lin' }, dp: 0,
              benchmark: 'Trailing 12-month trend',
              what: 'Assets of US retail money market funds (weekly).',
              read: 'Cash earning short-term rates. Large balances are potential fuel for risk assets if rates fall; rising balances can signal caution.' }),
          m({ id: 'mmf_total', name: 'Money Market Funds: Total Financial Assets', unit: 'US$ bn', freq: 'Quarterly', source: 'Federal Reserve (Z.1) via FRED', series: 'MMMFFAQ027S',
              fred: { id: 'MMMFFAQ027S', units: 'lin', scale: 0.001 }, dp: 0,
              benchmark: 'Trailing trend',
              what: 'Total financial assets of US money market funds, retail and institutional (quarterly, Fed Financial Accounts).',
              read: 'The full size of the cash pile. Published with a lag of about one quarter.' }),
        ],
      },
      {
        id: 'global', title: 'Global Fund Flows',
        metrics: [
          m({ id: 'gff_equity', name: 'Global Equity Fund Flows', unit: 'US$ bn', freq: 'Weekly', source: 'EPFR / LSEG Lipper (paid)',
              what: 'Weekly net flows into equity funds worldwide.', read: 'Paid data. To be decided later.' }),
          m({ id: 'gff_bond', name: 'Global Bond Fund Flows', unit: 'US$ bn', freq: 'Weekly', source: 'EPFR / LSEG Lipper (paid)',
              what: 'Weekly net flows into bond funds worldwide.', read: 'Paid data. To be decided later.' }),
          m({ id: 'gff_em', name: 'Emerging-Market Fund Flows', unit: 'US$ bn', freq: 'Weekly', source: 'EPFR / IIF (paid)',
              what: 'Net flows into EM equity and debt funds.', read: 'Paid data. To be decided later.' }),
          m({ id: 'gff_brazil', name: 'Brazil-Dedicated Fund Flows', unit: 'US$ bn', freq: 'Weekly', source: 'EPFR (paid)',
              what: 'Net flows into funds that invest only in Brazil.', read: 'Paid data. To be decided later.' }),
        ],
      },
    ],
  });
})();
