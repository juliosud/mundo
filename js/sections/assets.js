/* ============================================================
   04 · ASSET PERFORMANCE: instrument registry
   ------------------------------------------------------------
   Daily global markets monitor. Same rules as us.js:
   values come only from an official API (FRED today), never typed.

   fred:   { id, scale }  FRED series (null = not on FRED yet; a market-data
           provider will fill these in a later phase)
   kind:   'price'  → changes shown in %
           'yield'  → value in %, changes in basis points (bp)
           'spread' → value and changes in bp
   region: where the instrument shows on the regional tabs
   rel:    regions whose "regional context" strip also shows it
   quote:  FX quotation convention
   dataType: freshness label shown in the UI
   ============================================================ */
window.MUNDO = window.MUNDO || {};
MUNDO.sections = MUNDO.sections || [];

(function () {
  const EOD = 'End of day';
  const EOD_WEEKLY = 'End of day · released weekly';
  const MONTHLY = 'Monthly average';
  const NA = 'Not on FRED yet';

  const i = (def) => Object.assign({
    value: null, previous: null, period: null, history: null,
    dp: 2, kind: 'price', freq: 'Daily', dataType: def.fred ? EOD : NA, rel: [],
  }, def, { explain: def.what ? { what: def.what, read: def.read } : null });

  MUNDO.sections.push({
    id: 'assets',
    num: '04',
    title: 'Asset Performance',
    short: 'Asset Performance',
    status: 'active',
    layout: 'markets',
    question: 'What are financial markets doing today?',
    regions: [
      { id: 'americas', label: 'Americas' },
      { id: 'europe', label: 'Europe' },
      { id: 'apac', label: 'APAC' },
    ],
    groups: [
      /* ---------------- A. Equities ---------------- */
      {
        id: 'equity', title: 'Equities', short: 'Equities',
        metrics: [
          i({ id: 'spx', name: 'S&P 500', region: 'americas', country: 'United States', unit: 'pts', source: 'S&P Dow Jones Indices', series: 'SP500', fred: { id: 'SP500' },
              what: '500 large US companies, weighted by market value. The global equity benchmark.', read: 'The reference for US and global risk appetite. Compare it with the Russell 2000 (small caps) and the Nasdaq 100 (tech) to see how broad a move is.' }),
          i({ id: 'ndx', name: 'Nasdaq 100', region: 'americas', country: 'United States', unit: 'pts', source: 'Nasdaq', series: 'NASDAQ100', fred: { id: 'NASDAQ100' },
              what: 'The 100 largest non-financial companies on the Nasdaq. Heavy in technology.', read: 'Growth and tech barometer. Very sensitive to real yields: rising real yields tend to weigh on it.' }),
          i({ id: 'dji', name: 'Dow Jones', short: 'Dow Jones', region: 'americas', country: 'United States', unit: 'pts', source: 'S&P Dow Jones Indices', series: 'DJIA', fred: { id: 'DJIA' },
              what: '30 large US blue-chip companies, weighted by share price.', read: 'More industrial and value-tilted than the Nasdaq. A Dow-vs-Nasdaq gap shows rotation between value and growth.' }),
          i({ id: 'rut', name: 'Russell 2000', region: 'americas', country: 'United States', unit: 'pts', source: 'FTSE Russell', fred: null,
              what: '2,000 small US companies.', read: 'Small caps are more domestic and more sensitive to credit and interest rates. They lead in early recoveries.' }),
          i({ id: 'tsx', name: 'S&P/TSX Composite', short: 'TSX Comp', region: 'americas', country: 'Canada', unit: 'pts', source: 'S&P Dow Jones Indices', fred: null,
              what: 'Main Canadian equity index.', read: 'Heavy in banks, energy and materials, so it is sensitive to oil and metal prices.' }),
          i({ id: 'ibov', name: 'Ibovespa', region: 'americas', country: 'Brazil', unit: 'pts', source: 'B3', fred: null,
              what: 'Main Brazilian equity index.', read: 'Driven by commodities (Vale, Petrobras), banks, the Selic rate and USD/BRL.' }),
          i({ id: 'ipc', name: 'S&P/BMV IPC', short: 'MEX IPC', region: 'americas', country: 'Mexico', unit: 'pts', source: 'S&P / BMV', fred: null,
              what: 'Main Mexican equity index.', read: 'Linked to US growth, trade policy and the peso.' }),
          i({ id: 'sxxp', name: 'STOXX Europe 600', short: 'STOXX 600', region: 'europe', country: 'Europe', unit: 'pts', source: 'STOXX', fred: null,
              what: '600 companies across 17 European countries.', read: 'The broad European benchmark. Compare it with the S&P 500 for US-vs-Europe relative performance.' }),
          i({ id: 'dax', name: 'DAX', region: 'europe', country: 'Germany', unit: 'pts', source: 'Deutsche Börse', fred: null,
              what: '40 largest German companies (total-return index).', read: 'Exporter-heavy: sensitive to global trade, China and the euro.' }),
          i({ id: 'ukx', name: 'FTSE 100', region: 'europe', country: 'United Kingdom', unit: 'pts', source: 'FTSE Russell', fred: null,
              what: '100 largest UK-listed companies.', read: 'Mostly global multinationals and commodity producers. It often rises when the pound falls.' }),
          i({ id: 'cac', name: 'CAC 40', region: 'europe', country: 'France', unit: 'pts', source: 'Euronext', fred: null,
              what: '40 largest French companies.', read: 'Heavy in luxury and industrials, so it is sensitive to Chinese consumer demand.' }),
          i({ id: 'smi', name: 'SMI', region: 'europe', country: 'Switzerland', unit: 'pts', source: 'SIX', fred: null,
              what: '20 largest Swiss companies.', read: 'Defensive (healthcare, consumer staples). It tends to hold up in risk-off periods.' }),
          i({ id: 'nky', name: 'Nikkei 225', region: 'apac', country: 'Japan', unit: 'pts', source: 'Nikkei Inc.', series: 'NIKKEI225', fred: { id: 'NIKKEI225' },
              what: '225 large Japanese companies, weighted by share price.', read: 'Exporter-heavy: a weaker yen (higher USD/JPY) usually supports it. Also watch BOJ policy and JGB yields.' }),
          i({ id: 'hsi', name: 'Hang Seng', region: 'apac', country: 'Hong Kong', unit: 'pts', source: 'Hang Seng Indexes', fred: null,
              what: 'Main Hong Kong index, with many Chinese companies.', read: 'Offshore barometer of China sentiment, open to global investors.' }),
          i({ id: 'csi', name: 'CSI 300', region: 'apac', country: 'China', unit: 'pts', source: 'China Securities Index', fred: null,
              what: '300 largest stocks listed in Shanghai and Shenzhen.', read: 'Onshore Chinese equities, driven by domestic investors and policy support.' }),
          i({ id: 'nifty', name: 'Nifty 50', region: 'apac', country: 'India', unit: 'pts', source: 'NSE Indices', fred: null,
              what: '50 large Indian companies.', read: 'A structural-growth market. Sensitive to oil (India imports most of its oil) and foreign inflows.' }),
          i({ id: 'kospi', name: 'KOSPI', region: 'apac', country: 'South Korea', unit: 'pts', source: 'KRX', fred: null,
              what: 'All common stocks on the Korea Exchange.', read: 'Dominated by semiconductors: a read on the global tech and memory-chip cycle.' }),
          i({ id: 'asx', name: 'S&P/ASX 200', short: 'ASX 200', region: 'apac', country: 'Australia', unit: 'pts', source: 'S&P / ASX', fred: null,
              what: '200 largest Australian companies.', read: 'Banks and miners: sensitive to iron ore and Chinese demand.' }),
        ],
      },

      /* ---------------- B. Fixed income ---------------- */
      {
        id: 'rates', title: 'Fixed Income', short: 'Rates',
        metrics: [
          i({ id: 'us2y', name: 'US Treasury 2Y', short: 'UST 2Y', kind: 'yield', unit: '% yield', region: 'americas', rel: ['americas'], source: 'US Treasury (H.15)', series: 'DGS2', fred: { id: 'DGS2' },
              what: 'Yield on the 2-year Treasury note.', read: 'Tracks expected Fed policy. Yields up = bond prices down.' }),
          i({ id: 'us5y', name: 'US Treasury 5Y', short: 'UST 5Y', kind: 'yield', unit: '% yield', region: 'americas', source: 'US Treasury (H.15)', series: 'DGS5', fred: { id: 'DGS5' },
              what: 'Yield on the 5-year Treasury note.', read: 'Blends policy expectations with medium-term growth and inflation. Yields up = prices down.' }),
          i({ id: 'us10y', name: 'US Treasury 10Y', short: 'UST 10Y', kind: 'yield', unit: '% yield', region: 'americas', rel: ['americas'], source: 'US Treasury (H.15)', series: 'DGS10', fred: { id: 'DGS10' },
              what: 'Yield on the 10-year Treasury note, the global benchmark rate.', read: 'Sets mortgage and borrowing costs and the discount rate for equities. Yields up = prices down.' }),
          i({ id: 'us30y', name: 'US Treasury 30Y', short: 'UST 30Y', kind: 'yield', unit: '% yield', region: 'americas', source: 'US Treasury (H.15)', series: 'DGS30', fred: { id: 'DGS30' },
              what: 'Yield on the 30-year Treasury bond.', read: 'The long end: inflation risk, deficits and term premium. Yields up = prices down.' }),
          i({ id: 'bund10', name: 'German Bund 10Y', short: 'Bund 10Y', kind: 'yield', unit: '% yield', freq: 'Monthly', dataType: MONTHLY, region: 'europe', rel: ['europe'], source: 'OECD', series: 'IRLTLT01DEM156N', fred: { id: 'IRLTLT01DEM156N' },
              what: '10-year German government bond yield, the euro-area benchmark. On FRED as a monthly average (OECD), not daily.', read: 'Reflects ECB policy and European growth/inflation. The US–Bund gap influences EUR/USD.' }),
          i({ id: 'jgb10', name: 'Japan JGB 10Y', short: 'JGB 10Y', kind: 'yield', unit: '% yield', freq: 'Monthly', dataType: MONTHLY, region: 'apac', rel: ['apac'], source: 'OECD', series: 'IRLTLT01JPM156N', fred: { id: 'IRLTLT01JPM156N' },
              what: '10-year Japanese government bond yield. On FRED as a monthly average (OECD), not daily.', read: 'Driven by BOJ policy. Rising JGB yields can pull Japanese money home and strengthen the yen.' }),
          i({ id: 'brl10', name: 'Brazil 10Y', kind: 'yield', unit: '% yield', region: 'americas', rel: ['americas'], source: 'Tesouro Nacional', fred: null,
              what: '10-year Brazilian government bond yield.', read: 'Reflects the Selic outlook, inflation and fiscal risk in Brazil.' }),
          i({ id: 'ig', name: 'US IG Credit Spread', short: 'IG Spread', kind: 'spread', unit: 'bp', dp: 0, source: 'ICE BofA (OAS)', series: 'BAMLC0A0CM', fred: { id: 'BAMLC0A0CM', scale: 100 },
              what: 'Extra yield investment-grade corporate bonds pay over Treasuries (option-adjusted spread).', read: 'Widening = investors demand more for credit risk (risk-off). Tightening = confidence.' }),
          i({ id: 'hy', name: 'US High-Yield Spread', short: 'HY Spread', kind: 'spread', unit: 'bp', dp: 0, source: 'ICE BofA (OAS)', series: 'BAMLH0A0HYM2', fred: { id: 'BAMLH0A0HYM2', scale: 100 },
              what: 'Extra yield junk-rated corporate bonds pay over Treasuries.', read: 'The most sensitive credit stress gauge. Sharp widening often comes with equity sell-offs.' }),
        ],
      },

      /* ---------------- C. Foreign exchange ---------------- */
      {
        id: 'fx', title: 'Foreign Exchange', short: 'FX',
        metrics: [
          i({ id: 'dxy', name: 'DXY Dollar Index', short: 'DXY', quote: 'USD vs. 6 major currencies (ICE)', source: 'ICE', fred: null,
              what: 'The dollar against six major currencies (euro-heavy).', read: 'Up = dollar strengthening. A strong dollar tightens global financial conditions.' }),
          i({ id: 'usd_broad', name: 'USD Broad Index (Fed)', short: 'USD Broad', freq: 'Daily', dataType: EOD_WEEKLY, quote: 'USD vs. 26 trading partners, Jan 2006 = 100', source: 'Federal Reserve (H.10)', series: 'DTWEXBGS', fred: { id: 'DTWEXBGS' }, rel: ['americas'],
              what: 'The Fed\'s trade-weighted dollar index against 26 currencies. Shown here because DXY is not on FRED.', read: 'Up = dollar strengthening against the world. Broader than DXY (includes China, Mexico, Canada).' }),
          i({ id: 'eurusd', name: 'EUR/USD', dp: 4, dataType: EOD_WEEKLY, quote: 'USD per 1 EUR', source: 'Federal Reserve (H.10)', series: 'DEXUSEU', fred: { id: 'DEXUSEU' }, rel: ['europe'],
              what: 'Euro exchange rate: how many dollars one euro buys.', read: 'Up = euro stronger / dollar weaker. Driven by US–Europe rate gaps.' }),
          i({ id: 'usdjpy', name: 'USD/JPY', dp: 2, dataType: EOD_WEEKLY, quote: 'JPY per 1 USD', source: 'Federal Reserve (H.10)', series: 'DEXJPUS', fred: { id: 'DEXJPUS' }, rel: ['apac'],
              what: 'Yen exchange rate: how many yen one dollar buys.', read: 'Up = yen weaker. Very sensitive to the US–Japan rate gap and BOJ policy.' }),
          i({ id: 'gbpusd', name: 'GBP/USD', dp: 4, dataType: EOD_WEEKLY, quote: 'USD per 1 GBP', source: 'Federal Reserve (H.10)', series: 'DEXUSUK', fred: { id: 'DEXUSUK' }, rel: ['europe'],
              what: 'Pound exchange rate: how many dollars one pound buys.', read: 'Up = pound stronger. Watch Bank of England policy and UK fiscal news.' }),
          i({ id: 'usdbrl', name: 'USD/BRL', dp: 4, dataType: EOD_WEEKLY, quote: 'BRL per 1 USD', source: 'Federal Reserve (H.10)', series: 'DEXBZUS', fred: { id: 'DEXBZUS' }, rel: ['americas'],
              what: 'Brazilian real exchange rate: how many reais one dollar buys.', read: 'Up = real weaker. Sensitive to the Selic rate, commodity prices and Brazil fiscal risk.' }),
          i({ id: 'usdcnh', name: 'USD/CNH', dp: 4, quote: 'CNH per 1 USD (offshore yuan)', source: 'Market', fred: null,
              what: 'Offshore Chinese yuan, freely traded in Hong Kong.', read: 'Up = yuan weaker. Moves faster than the onshore rate on China news.' }),
          i({ id: 'usdcny', name: 'USD/CNY (onshore)', short: 'USD/CNY', dp: 4, dataType: EOD_WEEKLY, quote: 'CNY per 1 USD (onshore yuan)', source: 'Federal Reserve (H.10)', series: 'DEXCHUS', fred: { id: 'DEXCHUS' }, rel: ['apac'],
              what: 'Onshore Chinese yuan, managed by the PBOC. Shown here because CNH is not on FRED.', read: 'Up = yuan weaker. Tightly managed, so even small moves can signal policy intent.' }),
        ],
      },

      /* ---------------- D. Commodities ---------------- */
      {
        id: 'commodity', title: 'Commodities', short: 'Commodities',
        metrics: [
          i({ id: 'gold', name: 'Gold', unit: 'USD/oz', source: 'LBMA / COMEX', fred: null,
              what: 'Gold price per troy ounce.', read: 'Haven and inflation hedge. Tends to move opposite to real yields and the dollar.' }),
          i({ id: 'silver', name: 'Silver', unit: 'USD/oz', source: 'LBMA / COMEX', fred: null,
              what: 'Silver price per troy ounce.', read: 'Part precious metal, part industrial metal. More volatile than gold.' }),
          i({ id: 'wti', name: 'WTI Crude', short: 'WTI', unit: 'USD/bbl', source: 'EIA (Cushing spot)', series: 'DCOILWTICO', fred: { id: 'DCOILWTICO' }, rel: ['americas'],
              what: 'US crude oil spot price at Cushing, Oklahoma.', read: 'Feeds into headline inflation and energy stocks. Rising oil with a falling dollar points to global demand.' }),
          i({ id: 'brent', name: 'Brent Crude', short: 'Brent', unit: 'USD/bbl', source: 'EIA (Europe spot)', series: 'DCOILBRENTEU', fred: { id: 'DCOILBRENTEU' }, rel: ['europe'],
              what: 'International crude oil benchmark (North Sea).', read: 'The global oil price. Most sensitive to Middle East and supply news.' }),
          i({ id: 'natgas', name: 'Natural Gas (Henry Hub)', short: 'Nat Gas', unit: 'USD/MMBtu', source: 'EIA (Henry Hub spot)', series: 'DHHNGSP', fred: { id: 'DHHNGSP' },
              what: 'US natural gas spot price at Henry Hub, Louisiana.', read: 'Very volatile and weather-driven. Matters for utilities, industry and LNG exports.' }),
          i({ id: 'copper', name: 'Copper', unit: 'USD/t', dp: 0, freq: 'Monthly', dataType: MONTHLY, source: 'IMF', series: 'PCOPPUSDM', fred: { id: 'PCOPPUSDM' }, rel: ['apac'],
              what: 'Global copper price per metric ton. On FRED as a monthly average (IMF), not daily.', read: '"Dr. Copper": a read on global industrial demand, especially China.' }),
          i({ id: 'ironore', name: 'Iron Ore', unit: 'USD/t', freq: 'Monthly', dataType: MONTHLY, source: 'IMF', series: 'PIORECRUSDM', fred: { id: 'PIORECRUSDM' }, rel: ['apac'],
              what: 'Iron ore price per dry metric ton. On FRED as a monthly average (IMF), not daily.', read: 'Driven by Chinese steel and construction. Key for Australia, Brazil (Vale) and miners.' }),
        ],
      },

      /* ---------------- E. Volatility ---------------- */
      {
        id: 'vol', title: 'Volatility', short: 'Volatility',
        metrics: [
          i({ id: 'vix', name: 'VIX', unit: 'index', source: 'Cboe', series: 'VIXCLS', fred: { id: 'VIXCLS' }, rel: ['americas'],
              what: 'Expected S&P 500 volatility over the next 30 days, implied by options prices.', read: 'Below ~15 = calm, above ~25 = stress, above ~35 = panic. Spikes usually come with equity sell-offs.' }),
          i({ id: 'move', name: 'MOVE', unit: 'index', source: 'ICE BofA', fred: null,
              what: 'Expected volatility of US Treasury yields, implied by options.', read: 'The "VIX of bonds". High readings mean rate uncertainty, which often spills into stocks.' }),
        ],
      },
    ],
  });
})();
