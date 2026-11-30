/* ============================================================
   04 · ASSET PERFORMANCE: global markets through a Brazilian client lens
   ------------------------------------------------------------
   Values come only from official APIs. Nothing typed, nothing scraped.
     fred:    { id, scale }               FRED (St. Louis Fed)
     bcb:     { code }                    Banco Central do Brasil, SGS open-data API
     tesouro: { type, years }             Tesouro Nacional open data (Tesouro Direto rates):
                                          each day, the bond of `type` with maturity nearest `years`
     none of the above → "not connected" (needs a market-data provider, later phase)

   kind:   'price' → changes in % · 'yield' → value %, changes in bp · 'spread' → bp
   region / country: used by Global Drivers
   sub:    commodity sub-group (energy, metals, ag)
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

  // Common pieces
  const fx = (o) => i(Object.assign({ dataType: EOD_WEEKLY, source: 'Federal Reserve (H.10)', dp: 4 }, o));
  const y10m = (o) => i(Object.assign({ kind: 'yield', unit: '% yield', freq: 'Monthly', dataType: MONTHLY, source: 'OECD' }, o));

  MUNDO.sections.push({
    id: 'assets',
    num: '03',
    title: 'Asset Performance',
    short: 'Asset Performance',
    status: 'active',
    layout: 'markets',
    question: 'What are financial markets doing today, and what does it mean for Brazil?',

    // A. The five things to check first
    pulse: [
      { id: 'dxy', label: 'US Dollar', sub: 'DXY (computed)' },
      { id: 'us10y', label: 'UST 10Y' },
      { id: 'spx', label: 'Equities', sub: 'S&P 500 (global proxy)' },
      { id: 'brent', label: 'Commodities', sub: 'Brent' },
      { id: 'vix', label: 'Volatility', sub: 'VIX' },
    ],
    // B. Brazil market monitor (cards, in this order)
    brazil: ['usdbrl', 'ibov', 'selic', 'pre1y', 'pre3y', 'br10', 'br10real', 'brcds', 'ewz'],
    // C. Global drivers: per region, each country's equity index, 10Y yield and currency
    regions: [
      { id: 'americas', label: 'Americas', countries: [
        { name: 'United States', eq: 'spx', y10: 'us10y', fx: 'dxy' },
        { name: 'Canada', eq: 'tsx', y10: 'ca10', fx: 'usdcad' },
        { name: 'Brazil', eq: 'ibov', y10: 'br10', fx: 'usdbrl' },
        { name: 'Mexico', eq: 'ipc', y10: 'mx10', fx: 'usdmxn' },
      ] },
      { id: 'europe', label: 'Europe', countries: [
        { name: 'United Kingdom', eq: 'ukx', y10: 'gb10', fx: 'gbpusd' },
        { name: 'Germany', eq: 'dax', y10: 'bund10', fx: 'eurusd' },
        { name: 'France', eq: 'cac', y10: 'fr10', fx: 'eurusd' },
        { name: 'Switzerland', eq: 'smi', y10: 'ch10', fx: 'usdchf' },
        { name: 'Europe (broad)', eq: 'sxxp', y10: null, fx: 'eurusd' },
      ] },
      { id: 'apac', label: 'APAC', countries: [
        { name: 'China', eq: 'csi', y10: 'cn10', fx: 'usdcny' },
        { name: 'Japan', eq: 'nky', y10: 'jgb10', fx: 'usdjpy' },
        { name: 'India', eq: 'nifty', y10: 'in10', fx: 'usdinr' },
        { name: 'Hong Kong', eq: 'hsi', y10: null, fx: 'usdhkd' },
        { name: 'Australia', eq: 'asx', y10: 'au10', fx: 'audusd' },
        { name: 'South Korea', eq: 'kospi', y10: 'kr10', fx: 'usdkrw' },
      ] },
    ],

    groups: [
      /* ---------------- Brazil ---------------- */
      {
        id: 'brazil', title: 'Brazil', short: 'Brazil',
        metrics: [
          i({ id: 'usdbrl', name: 'USD/BRL', short: 'USD/BRL', dp: 4, quote: 'BRL per 1 USD (PTAX, sell)', region: 'americas', country: 'Brazil',
              source: 'Banco Central do Brasil (PTAX)', series: 'SGS 10813', bcb: { code: 10813 },
              what: 'Official BCB reference exchange rate (PTAX): how many reais one dollar buys.', read: 'Up = real weaker. Driven by the global dollar, the Selic–Fed rate gap, commodity prices and Brazil fiscal risk.',
              br: 'The single most watched Brazilian price: it hits inflation (imported goods), corporate dollar debt and foreign investors\' returns.' }),
          i({ id: 'ibov', name: 'Ibovespa', short: 'Ibovespa', unit: 'pts', region: 'americas', country: 'Brazil', source: 'B3',
              what: 'Main Brazilian equity index.', read: 'Heavy in commodities (Vale, Petrobras) and banks. Sensitive to the Selic rate, USD/BRL and foreign flows.',
              br: 'Not on any free official API (B3 data is licensed). It needs a market-data provider (next phase).' }),
          i({ id: 'selic', name: 'Selic Target', short: 'Selic', kind: 'yield', unit: '% p.a.', dp: 2, freq: 'Daily', source: 'Banco Central do Brasil (Copom)', series: 'SGS 432', bcb: { code: 432 },
              what: 'The Copom\'s policy rate target. The anchor of the whole Brazilian curve.', read: 'Changes only at Copom meetings. Compare it with the 1Y fixed rate: if the 1Y rate sits above Selic, the market prices hikes; below, cuts.',
              br: 'Sets the CDI, the benchmark for most Brazilian fixed income and bank funding.' }),
          i({ id: 'pre1y', name: 'Fixed-rate ~1Y (LTN)', short: 'Pré ~1Y', kind: 'yield', unit: '% p.a.', dataType: TD, source: 'Tesouro Nacional (Tesouro Direto)', tesouro: { type: 'Tesouro Prefixado', years: 1 },
              what: 'Yield on the Tesouro Prefixado (LTN) with maturity nearest 1 year. A public stand-in for short DI futures, which are licensed B3 data.', read: 'The market\'s expected average Selic over the next year, plus a premium. Versus the Selic target, it shows whether hikes or cuts are priced.',
              br: 'Tracks the short end of the DI curve that local banks and funds trade. Tesouro Direto rates are retail offer rates, so they sit slightly off the interbank market.' }),
          i({ id: 'pre3y', name: 'Fixed-rate ~3Y (LTN)', short: 'Pré ~3Y', kind: 'yield', unit: '% p.a.', dataType: TD, source: 'Tesouro Nacional (Tesouro Direto)', tesouro: { type: 'Tesouro Prefixado', years: 3 },
              what: 'Yield on the Tesouro Prefixado (LTN) with maturity nearest 3 years.', read: 'Medium part of the nominal curve: mixes the Selic path with inflation and fiscal risk premia.',
              br: 'The gap between ~3Y and ~1Y is the slope of the local curve. Steepening often reflects rising fiscal or inflation risk.' }),
          i({ id: 'br10', name: 'Brazil 10Y (NTN-F)', short: 'Brazil 10Y', kind: 'yield', unit: '% p.a.', dataType: TD, region: 'americas', country: 'Brazil', source: 'Tesouro Nacional (Tesouro Direto)', tesouro: { type: 'Tesouro Prefixado com Juros Semestrais', years: 10 },
              what: 'Nominal yield on the fixed-rate government bond with semi-annual coupons (NTN-F) nearest to 10 years.', read: 'Brazil\'s long-term borrowing cost. Driven by fiscal credibility, inflation expectations and global rates (UST 10Y).',
              br: 'The benchmark for long-term financing in reais. Compare it with the UST 10Y: the gap is part of the "Brazil premium".' }),
          i({ id: 'br10real', name: 'Brazil Real 10Y (NTN-B)', short: 'Real 10Y', kind: 'yield', unit: '% p.a. + IPCA', dataType: TD, source: 'Tesouro Nacional (Tesouro Direto)', tesouro: { type: 'Tesouro IPCA+ com Juros Semestrais', years: 10 },
              what: 'Real yield (above IPCA inflation) on the inflation-linked bond with semi-annual coupons (NTN-B) nearest to 10 years.', read: 'The real cost of long-term money in Brazil. Real yields of 6–7%+ are high by global standards and reflect fiscal risk.',
              br: 'Key for pension funds and insurers (liability matching). Nominal 10Y minus real 10Y ≈ implied long-term inflation.' }),
          i({ id: 'brcds', name: 'Brazil CDS 5Y', short: 'Brazil CDS', kind: 'spread', unit: 'bp', dp: 0, source: 'Markit / market',
              what: 'Cost of insuring Brazilian government debt against default for 5 years.', read: 'The market\'s real-time price of Brazil sovereign risk. Rising CDS usually comes with a weaker real.',
              br: 'Licensed data, not on any free official API. It needs a market-data provider (next phase).' }),
          i({ id: 'ewz', name: 'Brazil ETF (EWZ)', short: 'EWZ', unit: 'USD', source: 'NYSE Arca',
              what: 'iShares MSCI Brazil ETF, traded in New York in dollars.', read: 'How foreign investors see Brazilian equities in dollar terms. It trades when Brazil is closed (US hours).',
              br: 'Combines Ibovespa and USD/BRL moves. It needs a market-data provider (next phase).' }),
        ],
      },

      /* ---------------- Equities ---------------- */
      {
        id: 'equity', title: 'Equities', short: 'Equities',
        metrics: [
          i({ id: 'spx', name: 'S&P 500', region: 'americas', country: 'United States', unit: 'pts', source: 'S&P Dow Jones Indices', series: 'SP500', fred: { id: 'SP500' },
              what: '500 large US companies, weighted by market value. The global equity benchmark.', read: 'The reference for global risk appetite. On FRED it is published with a lag of a few days.',
              br: 'Global risk-on tends to bring foreign money into Brazilian assets. Risk-off tends to pull it out.' }),
          i({ id: 'ndx', name: 'Nasdaq 100', region: 'americas', country: 'United States', unit: 'pts', source: 'Nasdaq', series: 'NASDAQ100', fred: { id: 'NASDAQ100' },
              what: 'The 100 largest non-financial Nasdaq companies. Heavy in technology.', read: 'Growth and tech barometer. Very sensitive to US real yields.' }),
          i({ id: 'dji', name: 'Dow Jones', region: 'americas', country: 'United States', unit: 'pts', source: 'S&P Dow Jones Indices', series: 'DJIA', fred: { id: 'DJIA' },
              what: '30 large US blue-chip companies, weighted by share price.', read: 'More value- and industrial-tilted than the Nasdaq.' }),
          i({ id: 'rut', name: 'Russell 2000', region: 'americas', country: 'United States', unit: 'pts', source: 'FTSE Russell',
              what: '2,000 small US companies.', read: 'Domestic and credit-sensitive. It leads in early recoveries.' }),
          i({ id: 'tsx', name: 'S&P/TSX Composite', short: 'TSX Comp', region: 'americas', country: 'Canada', unit: 'pts', source: 'S&P / TMX',
              what: 'Main Canadian equity index.', read: 'Banks, energy and materials: a commodity-exporter peer to Brazil.' }),
          i({ id: 'ipc', name: 'S&P/BMV IPC', short: 'MEX IPC', region: 'americas', country: 'Mexico', unit: 'pts', source: 'S&P / BMV',
              what: 'Main Mexican equity index.', read: 'Linked to US growth and trade policy. Brazil\'s main LatAm peer for foreign investors.' }),
          i({ id: 'sxxp', name: 'STOXX Europe 600', short: 'STOXX 600', region: 'europe', country: 'Europe', unit: 'pts', source: 'STOXX',
              what: '600 companies across 17 European countries.', read: 'The broad European benchmark.' }),
          i({ id: 'ukx', name: 'FTSE 100', region: 'europe', country: 'United Kingdom', unit: 'pts', source: 'FTSE Russell',
              what: '100 largest UK-listed companies.', read: 'Global multinationals and commodity producers.' }),
          i({ id: 'dax', name: 'DAX', region: 'europe', country: 'Germany', unit: 'pts', source: 'Deutsche Börse',
              what: '40 largest German companies.', read: 'Exporter-heavy: sensitive to global trade and China.' }),
          i({ id: 'cac', name: 'CAC 40', region: 'europe', country: 'France', unit: 'pts', source: 'Euronext',
              what: '40 largest French companies.', read: 'Luxury and industrials: sensitive to Chinese demand.' }),
          i({ id: 'smi', name: 'SMI', region: 'europe', country: 'Switzerland', unit: 'pts', source: 'SIX',
              what: '20 largest Swiss companies.', read: 'Defensive (healthcare, staples).' }),
          i({ id: 'nky', name: 'Nikkei 225', region: 'apac', country: 'Japan', unit: 'pts', source: 'Nikkei Inc.', series: 'NIKKEI225', fred: { id: 'NIKKEI225' },
              what: '225 large Japanese companies, price-weighted.', read: 'Exporter-heavy: a weaker yen usually supports it. Watch BOJ policy.' }),
          i({ id: 'csi', name: 'CSI 300', region: 'apac', country: 'China', unit: 'pts', source: 'China Securities Index',
              what: '300 largest stocks in Shanghai and Shenzhen.', read: 'Onshore Chinese equities, driven by domestic policy.',
              br: 'China is Brazil\'s largest export market (iron ore, soy, oil). Chinese growth matters directly for Brazil.' }),
          i({ id: 'hsi', name: 'Hang Seng', region: 'apac', country: 'Hong Kong', unit: 'pts', source: 'Hang Seng Indexes',
              what: 'Main Hong Kong index, with many Chinese companies.', read: 'Offshore barometer of China sentiment.' }),
          i({ id: 'nifty', name: 'Nifty 50', region: 'apac', country: 'India', unit: 'pts', source: 'NSE Indices',
              what: '50 large Indian companies.', read: 'Structural growth. Competes with Brazil for emerging-market allocations.' }),
          i({ id: 'asx', name: 'S&P/ASX 200', short: 'ASX 200', region: 'apac', country: 'Australia', unit: 'pts', source: 'S&P / ASX',
              what: '200 largest Australian companies.', read: 'Banks and miners: a close commodity peer to Brazil (iron ore).' }),
          i({ id: 'kospi', name: 'KOSPI', region: 'apac', country: 'South Korea', unit: 'pts', source: 'KRX',
              what: 'All common stocks on the Korea Exchange.', read: 'Dominated by semiconductors: a read on the global tech cycle.' }),
        ],
      },

      /* ---------------- Rates ---------------- */
      {
        id: 'rates', title: 'Government Yields', short: 'Yields',
        metrics: [
          i({ id: 'us2y', name: 'US Treasury 2Y', short: 'UST 2Y', kind: 'yield', unit: '% yield', region: 'americas', country: 'United States', source: 'US Treasury (H.15)', series: 'DGS2', fred: { id: 'DGS2' },
              what: 'Yield on the 2-year Treasury note.', read: 'Tracks expected Fed policy. Yields up = bond prices down.' }),
          i({ id: 'us5y', name: 'US Treasury 5Y', short: 'UST 5Y', kind: 'yield', unit: '% yield', country: 'United States', source: 'US Treasury (H.15)', series: 'DGS5', fred: { id: 'DGS5' },
              what: 'Yield on the 5-year Treasury note.', read: 'Blends Fed policy expectations with medium-term growth and inflation.' }),
          i({ id: 'us10y', name: 'US Treasury 10Y', short: 'UST 10Y', kind: 'yield', unit: '% yield', region: 'americas', country: 'United States', source: 'US Treasury (H.15)', series: 'DGS10', fred: { id: 'DGS10' },
              what: 'Yield on the 10-year Treasury note, the world\'s benchmark rate.', read: 'Sets global borrowing costs and the discount rate for all assets. Yields up = prices down.',
              br: 'Higher US yields make EM assets relatively less attractive and tend to weaken the real and push up Brazilian yields.' }),
          i({ id: 'us30y', name: 'US Treasury 30Y', short: 'UST 30Y', kind: 'yield', unit: '% yield', country: 'United States', source: 'US Treasury (H.15)', series: 'DGS30', fred: { id: 'DGS30' },
              what: 'Yield on the 30-year Treasury bond.', read: 'Long end: inflation risk, deficits and term premium.' }),
          y10m({ id: 'ca10', name: 'Canada 10Y', short: 'Canada 10Y', country: 'Canada', series: 'IRLTLT01CAM156N', fred: { id: 'IRLTLT01CAM156N' },
              what: 'Canadian 10-year government yield (monthly average, OECD).', read: 'Closely tracks US yields.' }),
          y10m({ id: 'mx10', name: 'Mexico 10Y', short: 'Mexico 10Y', country: 'Mexico', series: 'IRLTLT01MXM156N', fred: { id: 'IRLTLT01MXM156N' },
              what: 'Mexican 10-year government yield (monthly average, OECD).', read: 'The main LatAm comparison for Brazilian long rates.' }),
          y10m({ id: 'gb10', name: 'UK Gilt 10Y', short: 'Gilt 10Y', country: 'United Kingdom', series: 'IRLTLT01GBM156N', fred: { id: 'IRLTLT01GBM156N' },
              what: 'UK 10-year government yield (monthly average, OECD).', read: 'Sensitive to Bank of England policy and UK fiscal news.' }),
          y10m({ id: 'bund10', name: 'German Bund 10Y', short: 'Bund 10Y', country: 'Germany', series: 'IRLTLT01DEM156N', fred: { id: 'IRLTLT01DEM156N' },
              what: 'German 10-year government yield, the euro-area benchmark (monthly average, OECD).', read: 'Reflects ECB policy and euro-area growth.' }),
          y10m({ id: 'fr10', name: 'France OAT 10Y', short: 'OAT 10Y', country: 'France', series: 'IRLTLT01FRM156N', fred: { id: 'IRLTLT01FRM156N' },
              what: 'French 10-year government yield (monthly average, OECD).', read: 'The OAT–Bund gap is a gauge of euro-area fiscal stress.' }),
          y10m({ id: 'ch10', name: 'Switzerland 10Y', short: 'Swiss 10Y', country: 'Switzerland', series: 'IRLTLT01CHM156N', fred: { id: 'IRLTLT01CHM156N' },
              what: 'Swiss 10-year government yield (monthly average, OECD).', read: 'Very low yields: a safe-haven market.' }),
          y10m({ id: 'jgb10', name: 'Japan JGB 10Y', short: 'JGB 10Y', country: 'Japan', series: 'IRLTLT01JPM156N', fred: { id: 'IRLTLT01JPM156N' },
              what: 'Japanese 10-year government yield (monthly average, OECD).', read: 'Driven by BOJ policy. Rising JGB yields can pull Japanese money home from abroad.' }),
          y10m({ id: 'au10', name: 'Australia 10Y', short: 'Aus 10Y', country: 'Australia', series: 'IRLTLT01AUM156N', fred: { id: 'IRLTLT01AUM156N' },
              what: 'Australian 10-year government yield (monthly average, OECD).', read: 'A commodity-economy peer to Brazil.' }),
          y10m({ id: 'kr10', name: 'Korea 10Y', short: 'Korea 10Y', country: 'South Korea', series: 'IRLTLT01KRM156N', fred: { id: 'IRLTLT01KRM156N' },
              what: 'Korean 10-year government yield (monthly average, OECD).', read: 'An EM-Asia benchmark yield.' }),
          i({ id: 'cn10', name: 'China 10Y', kind: 'yield', unit: '% yield', country: 'China', source: 'ChinaBond',
              what: 'Chinese 10-year government yield.', read: 'Falling yields signal weak Chinese growth and easing.' }),
          i({ id: 'in10', name: 'India 10Y', kind: 'yield', unit: '% yield', country: 'India', source: 'RBI / market',
              what: 'Indian 10-year government yield.', read: 'A high-yield EM peer to Brazil.' }),
        ],
      },

      /* ---------------- FX ---------------- */
      {
        id: 'fx', title: 'Currencies', short: 'FX',
        metrics: [
          i({ id: 'dxy', name: 'Dollar Index (DXY, computed)', short: 'DXY', dxy: true, dp: 2, dataType: PTAX, country: 'United States',
              quote: 'ICE DXY formula on BCB PTAX rates', source: 'Computed from Banco Central do Brasil PTAX rates',
              what: 'The US dollar against six major currencies (EUR 57.6%, JPY 13.6%, GBP 11.9%, CAD 9.1%, SEK 4.2%, CHF 3.6%), computed with ICE’s published DXY formula from the BCB’s official daily PTAX rates. Close to, but not identical with, ICE’s official DXY, which uses live market prices.',
              read: 'Up = dollar stronger. Euro-heavy, so it largely mirrors EUR/USD.',
              br: 'A rising dollar index usually comes with a weaker real and tighter conditions for Brazilian borrowers in dollars.' }),
          fx({ id: 'usd_broad', name: 'USD Broad Index (Fed)', short: 'USD Broad', dp: 2, quote: 'USD vs. 26 trading partners, Jan 2006 = 100', country: 'United States', series: 'DTWEXBGS', fred: { id: 'DTWEXBGS' },
              what: 'The Fed\'s trade-weighted dollar index against 26 currencies, including the real. Shown here because DXY is not on FRED.', read: 'Up = dollar stronger against the world.',
              br: 'A strong global dollar usually means a weaker real and tighter financial conditions for Brazil.' }),
          fx({ id: 'eurusd', ptax: 'EUR', dataType: PTAX, source: 'Banco Central do Brasil (PTAX)', name: 'EUR/USD', quote: 'USD per 1 EUR', series: 'DEXUSEU', fred: { id: 'DEXUSEU' },
              what: 'How many dollars one euro buys.', read: 'Up = euro stronger / dollar weaker.' }),
          fx({ id: 'gbpusd', ptax: 'GBP', dataType: PTAX, source: 'Banco Central do Brasil (PTAX)', name: 'GBP/USD', quote: 'USD per 1 GBP', series: 'DEXUSUK', fred: { id: 'DEXUSUK' },
              what: 'How many dollars one pound buys.', read: 'Up = pound stronger.' }),
          fx({ id: 'usdchf', ptax: 'CHF', dataType: PTAX, source: 'Banco Central do Brasil (PTAX)', name: 'USD/CHF', quote: 'CHF per 1 USD', series: 'DEXSZUS', fred: { id: 'DEXSZUS' },
              what: 'How many Swiss francs one dollar buys.', read: 'Up = franc weaker. The franc is a haven: it strengthens in stress.' }),
          fx({ id: 'usdjpy', ptax: 'JPY', dataType: PTAX, source: 'Banco Central do Brasil (PTAX)', name: 'USD/JPY', dp: 2, quote: 'JPY per 1 USD', series: 'DEXJPUS', fred: { id: 'DEXJPUS' },
              what: 'How many yen one dollar buys.', read: 'Up = yen weaker. Yen funding trades ("carry") can unwind sharply and hit high-yielders like the real.' }),
          fx({ id: 'usdcny', name: 'USD/CNY (onshore)', short: 'USD/CNY', quote: 'CNY per 1 USD (onshore)', series: 'DEXCHUS', fred: { id: 'DEXCHUS' },
              what: 'Onshore yuan, managed by the PBOC. Shown because offshore CNH is not on FRED.', read: 'Up = yuan weaker.',
              br: 'A weaker yuan can signal Chinese slowdown, which matters for Brazilian commodity exports.' }),
          i({ id: 'usdcnh', name: 'USD/CNH', dp: 4, quote: 'CNH per 1 USD (offshore)', source: 'Market',
              what: 'Offshore yuan, freely traded in Hong Kong.', read: 'Up = yuan weaker. Reacts faster than onshore CNY.' }),
          fx({ id: 'usdinr', name: 'USD/INR', dp: 2, quote: 'INR per 1 USD', series: 'DEXINUS', fred: { id: 'DEXINUS' },
              what: 'How many Indian rupees one dollar buys.', read: 'Up = rupee weaker.' }),
          fx({ id: 'usdhkd', name: 'USD/HKD', quote: 'HKD per 1 USD (pegged 7.75–7.85)', series: 'DEXHKUS', fred: { id: 'DEXHKUS' },
              what: 'Hong Kong dollar, pegged to the US dollar in a 7.75–7.85 band.', read: 'Moves within the band. Pressure at the edges signals capital-flow stress.' }),
          fx({ id: 'audusd', ptax: 'AUD', dataType: PTAX, source: 'Banco Central do Brasil (PTAX)', name: 'AUD/USD', quote: 'USD per 1 AUD', series: 'DEXUSAL', fred: { id: 'DEXUSAL' },
              what: 'How many dollars one Australian dollar buys.', read: 'Up = Aussie stronger. A commodity currency, often moving with the real.' }),
          fx({ id: 'usdcad', ptax: 'CAD', dataType: PTAX, source: 'Banco Central do Brasil (PTAX)', name: 'USD/CAD', quote: 'CAD per 1 USD', series: 'DEXCAUS', fred: { id: 'DEXCAUS' },
              what: 'How many Canadian dollars one US dollar buys.', read: 'Up = loonie weaker. Moves with oil.' }),
          fx({ id: 'usdmxn', name: 'USD/MXN', quote: 'MXN per 1 USD', series: 'DEXMXUS', fred: { id: 'DEXMXUS' },
              what: 'How many Mexican pesos one dollar buys.', read: 'Up = peso weaker. The most liquid LatAm currency: often a proxy hedge for EM risk.',
              br: 'The real and the peso often move together on global EM sentiment. A gap between them points to Brazil-specific news.' }),
          fx({ id: 'usdkrw', name: 'USD/KRW', dp: 2, quote: 'KRW per 1 USD', series: 'DEXKOUS', fred: { id: 'DEXKOUS' },
              what: 'How many Korean won one dollar buys.', read: 'Up = won weaker. Sensitive to global tech trade.' }),
        ],
      },

      /* ---------------- Commodities ---------------- */
      {
        id: 'commodity', title: 'Commodities', short: 'Commodities',
        metrics: [
          i({ id: 'brent', name: 'Brent Crude', short: 'Brent', sub: 'energy', unit: 'USD/bbl', source: 'EIA (Europe spot)', series: 'DCOILBRENTEU', fred: { id: 'DCOILBRENTEU' },
              what: 'International crude oil benchmark (North Sea).', read: 'The global oil price, sensitive to OPEC+ and geopolitics.',
              br: 'Petrobras prices fuel off international parity, so Brent feeds Brazilian inflation, Petrobras earnings and the trade balance (Brazil is a net oil exporter).' }),
          i({ id: 'wti', name: 'WTI Crude', short: 'WTI', sub: 'energy', unit: 'USD/bbl', source: 'EIA (Cushing spot)', series: 'DCOILWTICO', fred: { id: 'DCOILWTICO' },
              what: 'US crude oil spot price.', read: 'US benchmark. The Brent–WTI gap reflects transport and regional supply.' }),
          i({ id: 'natgas', name: 'Natural Gas (Henry Hub)', short: 'Nat Gas', sub: 'energy', unit: 'USD/MMBtu', source: 'EIA (Henry Hub spot)', series: 'DHHNGSP', fred: { id: 'DHHNGSP' },
              what: 'US natural gas spot price.', read: 'Very volatile and weather-driven.' }),
          i({ id: 'ironore', name: 'Iron Ore', sub: 'metals', unit: 'USD/t', freq: 'Monthly', dataType: MONTHLY, source: 'IMF', series: 'PIORECRUSDM', fred: { id: 'PIORECRUSDM' },
              what: 'Iron ore price per dry metric ton (monthly average, IMF).', read: 'Driven by Chinese steel and construction.',
              br: 'One of Brazil\'s top exports and the core of Vale, a large Ibovespa weight.' }),
          i({ id: 'copper', name: 'Copper', sub: 'metals', unit: 'USD/t', dp: 0, freq: 'Monthly', dataType: MONTHLY, source: 'IMF', series: 'PCOPPUSDM', fred: { id: 'PCOPPUSDM' },
              what: 'Global copper price per metric ton (monthly average, IMF).', read: '"Dr. Copper": a read on global industrial demand.' }),
          i({ id: 'gold', name: 'Gold', sub: 'metals', unit: 'USD/oz', source: 'LBMA / COMEX',
              what: 'Gold price per troy ounce.', read: 'Haven and inflation hedge. Moves opposite to real yields and the dollar.' }),
          i({ id: 'silver', name: 'Silver', sub: 'metals', unit: 'USD/oz', source: 'LBMA / COMEX',
              what: 'Silver price per troy ounce.', read: 'Part precious, part industrial. More volatile than gold.' }),
          i({ id: 'soy', name: 'Soybeans', sub: 'ag', unit: 'USD/t', freq: 'Monthly', dataType: MONTHLY, source: 'IMF', series: 'PSOYBUSDM', fred: { id: 'PSOYBUSDM' },
              what: 'Global soybean price per metric ton (monthly average, IMF).', read: 'Driven by Chinese demand and US/Brazil harvests.',
              br: 'Brazil is the world\'s largest soybean exporter. Prices drive agribusiness income and the trade surplus.' }),
          i({ id: 'corn', name: 'Corn', sub: 'ag', unit: 'USD/t', freq: 'Monthly', dataType: MONTHLY, source: 'IMF', series: 'PMAIZMTUSDM', fred: { id: 'PMAIZMTUSDM' },
              what: 'Global corn (maize) price per metric ton (monthly average, IMF).', read: 'Weather and biofuel demand matter.',
              br: 'Brazil is a top corn exporter (second crop, "safrinha").' }),
          i({ id: 'coffee', name: 'Coffee (Arabica)', short: 'Coffee', sub: 'ag', unit: 'US¢/lb', freq: 'Monthly', dataType: MONTHLY, source: 'IMF', series: 'PCOFFOTMUSDM', fred: { id: 'PCOFFOTMUSDM' },
              what: 'Other mild arabica coffee price (monthly average, IMF).', read: 'Very sensitive to Brazilian weather (frost, drought).',
              br: 'Brazil is the world\'s largest coffee producer and exporter.' }),
          i({ id: 'sugar', name: 'Sugar No. 11', short: 'Sugar', sub: 'ag', unit: 'US¢/lb', freq: 'Monthly', dataType: MONTHLY, source: 'IMF', series: 'PSUGAISAUSDM', fred: { id: 'PSUGAISAUSDM' },
              what: 'World raw sugar price (ICE No. 11, monthly average, IMF).', read: 'Linked to Brazilian cane harvests and ethanol economics.',
              br: 'Brazil is the largest sugar exporter. Mills switch between sugar and ethanol depending on prices.' }),
        ],
      },

      /* ---------------- Volatility & credit ---------------- */
      {
        id: 'risk', title: 'Volatility & Credit', short: 'Vol & Credit',
        metrics: [
          i({ id: 'vix', name: 'VIX', unit: 'index', source: 'Cboe', series: 'VIXCLS', fred: { id: 'VIXCLS' },
              what: 'Expected S&P 500 volatility over the next 30 days, from options prices.', read: 'Below ~15 = calm, above ~25 = stress, above ~35 = panic.',
              br: 'VIX spikes usually mean foreign outflows from EM, a weaker real and wider Brazilian spreads.' }),
          i({ id: 'move', name: 'MOVE', unit: 'index', source: 'ICE BofA',
              what: 'Expected volatility of US Treasury yields, from options.', read: 'The "VIX of bonds". High readings mean rate uncertainty.' }),
          i({ id: 'ig', name: 'US IG Credit Spread', short: 'US IG', kind: 'spread', unit: 'bp', dp: 0, source: 'ICE BofA (OAS)', series: 'BAMLC0A0CM', fred: { id: 'BAMLC0A0CM', scale: 100 },
              what: 'Extra yield US investment-grade corporate bonds pay over Treasuries.', read: 'Widening = more credit fear (risk-off).' }),
          i({ id: 'hy', name: 'US High-Yield Spread', short: 'US HY', kind: 'spread', unit: 'bp', dp: 0, source: 'ICE BofA (OAS)', series: 'BAMLH0A0HYM2', fred: { id: 'BAMLH0A0HYM2', scale: 100 },
              what: 'Extra yield US junk-rated corporate bonds pay over Treasuries.', read: 'The most sensitive credit stress gauge.' }),
          i({ id: 'emsov', name: 'EM Sovereign Spread (EMBI)', short: 'EM Sovereign', kind: 'spread', unit: 'bp', dp: 0, source: 'J.P. Morgan',
              what: 'Spread of emerging-market dollar government bonds over Treasuries (J.P. Morgan EMBI).', read: 'Licensed data, not on FRED. EM corporate spreads are shown below as the closest available measure.' }),
          i({ id: 'emcorp', name: 'EM Corporate Spread', short: 'EM Corp', kind: 'spread', unit: 'bp', dp: 0, source: 'ICE BofA (OAS)', series: 'BAMLEMCBPIOAS', fred: { id: 'BAMLEMCBPIOAS', scale: 100 },
              what: 'Spread of emerging-market dollar corporate bonds over Treasuries (ICE BofA EM Corporate Plus).', read: 'Widening = rising EM credit risk.',
              br: 'Brazilian companies are a large part of EM corporate issuance. Wider spreads raise their dollar funding costs.' }),
          i({ id: 'latamcorp', name: 'LatAm Corporate Spread', short: 'LatAm Corp', kind: 'spread', unit: 'bp', dp: 0, source: 'ICE BofA (OAS)', series: 'BAMLEMRLCRPILAOAS', fred: { id: 'BAMLEMRLCRPILAOAS', scale: 100 },
              what: 'Spread of Latin American dollar corporate bonds over Treasuries.', read: 'Regional credit stress gauge.',
              br: 'The closest daily credit gauge to Brazil available for free. Compare it with the EM spread: a gap points to LatAm-specific risk.' }),
        ],
      },
    ],
  });
})();
