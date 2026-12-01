/* ============================================================
   03 · ASSET PERFORMANCE: global markets, essential indicators
   ------------------------------------------------------------
   Five groups, shown as a tile mosaic (Overview) and a table (Performance).
   Values come only from official APIs. Nothing typed, nothing scraped.
     fred:    { id, scale }               FRED (St. Louis Fed)
     bcb:     { code }                    Banco Central do Brasil, SGS open-data API
     ptax:    'EUR' | 'JPY' | …           Banco Central do Brasil, PTAX daily fixing
     dxy:     true                        DXY computed from PTAX with ICE's formula
     tesouro: { type, years }             Tesouro Nacional open data (Tesouro Direto rates):
                                          each day, the bond of `type` with maturity nearest `years`
     none of the above → "not connected" (licensed data: needs a market-data provider)

   kind:   'price' → changes in % · 'yield' → value %, changes in bp
   tag:    short label shown next to the name in the Over time table
   br:     "Why it matters for Brazil" note (structural relationships, not forecasts)
   ============================================================ */
window.MUNDO = window.MUNDO || {};
MUNDO.sections = MUNDO.sections || [];

(function () {
  const EOD = 'End of day';
  const EOD_WEEKLY = 'End of day · released weekly';
  const MONTHLY = 'Monthly average';
  const TD = 'Tesouro Direto morning rate · daily';
  const PTAX = 'BCB PTAX fixing · daily (~13h Brasília)';
  const NA = 'Not connected';

  const i = (def) => Object.assign({
    value: null, previous: null, period: null, history: null,
    dp: 2, kind: 'price', freq: 'Daily', rel: [],
    dataType: (def.fred || def.bcb || def.tesouro) ? EOD : NA,
  }, def, { explain: def.what ? { what: def.what, read: def.read, br: def.br } : null });

  const fx = (o) => i(Object.assign({ dataType: PTAX, source: 'Banco Central do Brasil (PTAX)', dp: 4 }, o));

  MUNDO.sections.push({
    id: 'assets',
    num: '03',
    title: 'Performance',
    short: 'Performance',
    status: 'active',
    layout: 'markets',
    kicker: 'Global markets · essential indicators',
    question: 'What are financial markets doing, and what does it mean for Brazil?',

    groups: [
      /* ---------------- 01 Equities ---------------- */
      {
        id: 'equity', num: '01', title: 'Equities', short: 'Equities', sub: 'US · Brazil · Global',
        metrics: [
          i({ id: 'spx', tag: 'US', name: 'S&P 500', country: 'United States', unit: 'pts', source: 'S&P Dow Jones Indices', series: 'SP500', fred: { id: 'SP500' },
              what: '500 large US companies, weighted by market value. The global equity benchmark.', read: 'The reference for global risk appetite. On FRED it is published with a lag of a few days.',
              br: 'Global risk-on tends to bring foreign money into Brazilian assets. Risk-off tends to pull it out.' }),
          i({ id: 'ndx', tag: 'US', name: 'Nasdaq 100', country: 'United States', unit: 'pts', source: 'Nasdaq', series: 'NASDAQ100', fred: { id: 'NASDAQ100' },
              what: 'The 100 largest non-financial Nasdaq companies. Heavy in technology.', read: 'Growth and tech barometer. Very sensitive to US real yields.' }),
          i({ id: 'ibov', tag: 'BR', name: 'Ibovespa', country: 'Brazil', unit: 'pts', source: 'B3',
              what: 'Main Brazilian equity index.', read: 'Heavy in commodities (Vale, Petrobras) and banks. Sensitive to the Selic rate, USD/BRL and foreign flows.',
              br: 'Not on any free official API (B3 data is licensed). It needs a market-data provider.' }),
          i({ id: 'msciw', tag: 'GLOBAL', name: 'MSCI World', country: 'Global', unit: 'pts', source: 'MSCI',
              what: 'Large and mid-cap stocks across 23 developed markets (about 70% US).', read: 'The benchmark for global developed-market equities.',
              br: 'MSCI index data is licensed and not on any free official API. It needs a market-data provider.' }),
          i({ id: 'mscie', tag: 'EM', name: 'MSCI Emerging Markets', short: 'MSCI EM', country: 'Global', unit: 'pts', source: 'MSCI',
              what: 'Large and mid-cap stocks across 24 emerging markets. Brazil is about 4–5% of the index.', read: 'The benchmark most EM funds are measured against. China, Taiwan and India dominate it.',
              br: 'Flows into EM funds reach Brazil through this index. Licensed data: it needs a market-data provider.' }),
        ],
      },

      /* ---------------- 02 Fixed income ---------------- */
      {
        id: 'rates', num: '02', title: 'Fixed Income', short: 'Fixed Income', sub: 'US · Brazil',
        metrics: [
          i({ id: 'us10y', tag: 'US', name: 'US Treasury 10Y', short: 'US 10Y', kind: 'yield', unit: '% yield', country: 'United States', source: 'US Treasury (H.15)', series: 'DGS10', fred: { id: 'DGS10' },
              what: 'Yield on the 10-year Treasury note, the world\'s benchmark rate.', read: 'Sets global borrowing costs and the discount rate for all assets. Yields up = prices down.',
              br: 'Higher US yields make EM assets relatively less attractive and tend to weaken the real and push up Brazilian yields.' }),
          i({ id: 'us2y', tag: 'US', name: 'US Treasury 2Y', short: 'US 2Y', kind: 'yield', unit: '% yield', country: 'United States', source: 'US Treasury (H.15)', series: 'DGS2', fred: { id: 'DGS2' },
              what: 'Yield on the 2-year Treasury note.', read: 'Tracks expected Fed policy. Yields up = bond prices down.',
              br: 'The Selic–Fed gap (carry) is a key driver of the real: a lower US 2Y makes Brazilian rates relatively more attractive.' }),
          i({ id: 'br10', tag: 'BR', name: 'Brazil 10Y (NTN-F)', short: 'Brazil 10Y', kind: 'yield', unit: '% p.a.', dataType: TD, country: 'Brazil', source: 'Tesouro Nacional (Tesouro Direto)', tesouro: { type: 'Tesouro Prefixado com Juros Semestrais', years: 10 },
              what: 'Nominal yield on the fixed-rate government bond with semi-annual coupons (NTN-F) nearest to 10 years.', read: 'Brazil\'s long-term borrowing cost. Driven by fiscal credibility, inflation expectations and global rates (US 10Y).',
              br: 'The benchmark for long-term financing in reais. Compare it with the US 10Y: the gap is part of the "Brazil premium".' }),
          i({ id: 'cdi', tag: 'BR', name: 'Brazil DI Rate (CDI)', short: 'DI Rate', kind: 'yield', unit: '% p.a.', country: 'Brazil', source: 'Banco Central do Brasil (B3 DI rate)', series: 'SGS 4389', bcb: { code: 4389 },
              what: 'The overnight interbank deposit rate (Taxa DI / CDI), annualized on a 252-business-day basis. Published by the BCB from B3 data.', read: 'Sits just below the Selic target and moves only when the Copom changes it.',
              br: 'The benchmark most Brazilian fixed income, funds and bank funding are priced against ("% do CDI"). DI futures, which price its future path, are licensed B3 data.' }),
        ],
      },

      /* ---------------- 03 Foreign exchange ---------------- */
      {
        id: 'fx', num: '03', title: 'Foreign Exchange', short: 'FX', sub: 'Global currencies · Brazil',
        metrics: [
          i({ id: 'dxy', tag: 'USD', name: 'Dollar Index (DXY, computed)', short: 'DXY', dxy: true, dp: 2, dataType: PTAX, country: 'United States',
              quote: 'ICE DXY formula on BCB PTAX rates', source: 'Computed from Banco Central do Brasil PTAX rates',
              what: 'The US dollar against six major currencies (EUR 57.6%, JPY 13.6%, GBP 11.9%, CAD 9.1%, SEK 4.2%, CHF 3.6%), computed with ICE’s published DXY formula from the BCB’s official daily PTAX rates. Close to, but not identical with, ICE’s official DXY, which uses live market prices.',
              read: 'Up = dollar stronger. Euro-heavy, so it largely mirrors EUR/USD.',
              br: 'A rising dollar index usually comes with a weaker real and tighter conditions for Brazilian borrowers in dollars.' }),
          fx({ id: 'eurusd', tag: 'EUR', ptax: 'EUR', name: 'EUR/USD', quote: 'USD per 1 EUR', series: 'DEXUSEU', fred: { id: 'DEXUSEU' },
              what: 'How many dollars one euro buys.', read: 'Up = euro stronger / dollar weaker.' }),
          fx({ id: 'usdjpy', tag: 'JPY', ptax: 'JPY', name: 'USD/JPY', dp: 2, quote: 'JPY per 1 USD', series: 'DEXJPUS', fred: { id: 'DEXJPUS' },
              what: 'How many yen one dollar buys.', read: 'Up = yen weaker. Yen funding trades ("carry") can unwind sharply and hit high-yielders like the real.' }),
          i({ id: 'usdbrl', tag: 'BR', name: 'USD/BRL', dp: 4, dataType: PTAX, quote: 'BRL per 1 USD (PTAX, sell)', country: 'Brazil',
              source: 'Banco Central do Brasil (PTAX)', series: 'SGS 10813', bcb: { code: 10813 },
              what: 'Official BCB reference exchange rate (PTAX): how many reais one dollar buys.', read: 'Up = real weaker. Driven by the global dollar, the Selic–Fed rate gap, commodity prices and Brazil fiscal risk.',
              br: 'The single most watched Brazilian price: it hits inflation (imported goods), corporate dollar debt and foreign investors\' returns.' }),
        ],
      },

      /* ---------------- 04 Commodities ---------------- */
      {
        id: 'commodity', num: '04', title: 'Commodities', short: 'Commodities', sub: 'Global benchmarks',
        metrics: [
          i({ id: 'brent', tag: 'ENERGY', name: 'Brent Crude', short: 'Brent', unit: 'USD/bbl', source: 'EIA (Europe spot)', series: 'DCOILBRENTEU', fred: { id: 'DCOILBRENTEU' },
              what: 'International crude oil benchmark (North Sea).', read: 'The global oil price, sensitive to OPEC+ and geopolitics.',
              br: 'Petrobras prices fuel off international parity, so Brent feeds Brazilian inflation, Petrobras earnings and the trade balance (Brazil is a net oil exporter).' }),
          i({ id: 'gold', tag: 'METALS', name: 'Gold', unit: 'USD/oz', source: 'LBMA / COMEX',
              what: 'Gold price per troy ounce.', read: 'Haven and inflation hedge. Moves opposite to real yields and the dollar.',
              br: 'LBMA gold prices are licensed and no longer on FRED. It needs a market-data provider.' }),
          i({ id: 'copper', tag: 'METALS', name: 'Copper', unit: 'USD/t', dp: 0, freq: 'Monthly', dataType: MONTHLY, source: 'IMF', series: 'PCOPPUSDM', fred: { id: 'PCOPPUSDM' },
              what: 'Global copper price per metric ton (monthly average, IMF).', read: '"Dr. Copper": a read on global industrial demand.' }),
          i({ id: 'soy', tag: 'AGRI', name: 'Soybeans', unit: 'USD/t', freq: 'Monthly', dataType: MONTHLY, source: 'IMF', series: 'PSOYBUSDM', fred: { id: 'PSOYBUSDM' },
              what: 'Global soybean price per metric ton (monthly average, IMF).', read: 'Driven by Chinese demand and US/Brazil harvests.',
              br: 'Brazil is the world\'s largest soybean exporter. Prices drive agribusiness income and the trade surplus.' }),
          i({ id: 'ironore', tag: 'METALS', name: 'Iron Ore', unit: 'USD/t', freq: 'Monthly', dataType: MONTHLY, source: 'IMF', series: 'PIORECRUSDM', fred: { id: 'PIORECRUSDM' },
              what: 'Iron ore price per dry metric ton (monthly average, IMF).', read: 'Driven by Chinese steel and construction.',
              br: 'One of Brazil\'s top exports and the core of Vale, a large Ibovespa weight.' }),
        ],
      },

      /* ---------------- 05 Volatility ---------------- */
      {
        id: 'risk', num: '05', title: 'Volatility', short: 'Volatility', sub: 'Global risk',
        metrics: [
          i({ id: 'vix', tag: 'US EQUITY', name: 'VIX', unit: 'index', source: 'Cboe', series: 'VIXCLS', fred: { id: 'VIXCLS' },
              what: 'Expected S&P 500 volatility over the next 30 days, from options prices.', read: 'Below ~15 = calm, above ~25 = stress, above ~35 = panic.',
              br: 'VIX spikes usually mean foreign outflows from EM, a weaker real and wider Brazilian spreads.' }),
          i({ id: 'move', tag: 'US RATES', name: 'MOVE', unit: 'index', source: 'ICE BofA',
              what: 'Expected volatility of US Treasury yields, from options.', read: 'The "VIX of bonds". High readings mean rate uncertainty.',
              br: 'ICE licenses the MOVE index; it is not on any free official API. It needs a market-data provider.' }),
        ],
      },
    ],
  });
})();
