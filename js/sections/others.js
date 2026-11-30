/* ============================================================
   02–07: section outlines
   ------------------------------------------------------------
   Structure only: metric names, no metadata yet. These will be
   filled in (unit / freq / source / series / benchmark) the same
   way as us.js when each section gets its turn.
   ============================================================ */
window.MUNDO = window.MUNDO || {};
MUNDO.sections = MUNDO.sections || [];

(function () {
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  // Build a placeholder metric list from names. `prefix` keeps ids unique across groups.
  const list = (prefix, names) => names.map((name) => ({
    id: prefix + '_' + slug(name), name,
    unit: null, freq: null, source: null, series: null, benchmark: null, note: null,
    value: null, previous: null, period: null, history: null,
  }));
  const g = (id, title, names, extra) => Object.assign({ id, title, metrics: list(id, names) }, extra || {});

  const sectors11 = ['Technology', 'Financials', 'Energy', 'Healthcare', 'Industrials', 'Consumer Discretionary',
    'Consumer Staples', 'Utilities', 'Materials', 'Real Estate', 'Communication Services'];

  MUNDO.sections.push(
    {
      id: 'global', num: '02', title: 'Global Economy', short: 'Global Economy', status: 'planned',
      question: 'What is happening in global markets?',
      groups: [
        g('eu', 'Europe', ['GDP', 'CPI / HICP', 'Unemployment', 'Manufacturing PMI', 'Services PMI', 'ECB Interest Rate', 'German Industrial Production', 'German Bund Yields']),
        g('cn', 'China', ['GDP', 'Manufacturing PMI (NBS)', 'Manufacturing PMI (Caixin)', 'Services PMI', 'Industrial Production', 'Retail Sales', 'Fixed Asset Investment', 'CPI', 'PPI', 'Exports', 'Imports', 'PBOC Interest Rates']),
        g('jp', 'Japan', ['GDP', 'CPI', 'Unemployment', 'Industrial Production', 'Tankan Survey', 'BOJ Interest Rate', 'Wage Growth', 'USD/JPY']),
        g('br', 'Brazil', ['GDP', 'IPCA Inflation', 'Unemployment', 'Selic Interest Rate', 'Industrial Production', 'Retail Sales', 'USD/BRL', 'Ibovespa', 'Fiscal Balance', 'Government Debt']),
        g('geo', 'Geopolitics', ['US–China Relations', 'Middle East', 'Russia–Ukraine', 'Taiwan', 'Trade Policy and Tariffs', 'Sanctions', 'Elections', 'Energy Security'], { type: 'topics' }),
      ],
    },
    {
      id: 'flows', num: '03', title: 'Capital Flows', short: 'Capital Flows', status: 'planned',
      question: 'Where is capital flowing?',
      groups: [
        g('alloc', 'Asset Allocation', ['Global Equity Fund Flows', 'Global Bond Fund Flows', 'Money-Market Fund Flows', 'Cash Allocations', 'Developed vs. Emerging Markets']),
        g('region', 'Regional Flows', ['United States', 'Europe', 'Japan', 'China', 'India', 'Brazil', 'Emerging Markets']),
        g('sector', 'Sector Flows', sectors11),
        g('fi', 'Fixed Income Flows', ['Government Bonds', 'Investment Grade', 'High Yield', 'Emerging Market Debt', 'Short Duration', 'Long Duration']),
      ],
    },
    {
      id: 'assets', num: '04', title: 'Asset Performance', short: 'Asset Performance', status: 'planned',
      question: 'Which assets are performing well or poorly?',
      groups: [
        g('eq', 'Equities', ['S&P 500', 'Nasdaq', 'Nasdaq 100', 'Dow Jones', 'Russell 2000', 'STOXX 600', 'DAX', 'FTSE 100', 'Nikkei 225', 'Hang Seng', 'CSI 300', 'Ibovespa']),
        g('fi', 'Fixed Income', ['US Treasury 2Y', 'US Treasury 5Y', 'US Treasury 10Y', 'US Treasury 30Y', 'German Bund', 'Japanese Government Bonds', 'Brazilian Government Bonds', 'Investment Grade Spreads', 'High Yield Spreads']),
        g('fx', 'Foreign Exchange', ['DXY', 'EUR/USD', 'USD/JPY', 'GBP/USD', 'USD/BRL', 'USD/CNH']),
        g('cmd', 'Commodities', ['Gold', 'Silver', 'WTI', 'Brent', 'Natural Gas', 'Copper', 'Iron Ore']),
        g('vol', 'Volatility', ['VIX', 'MOVE']),
      ],
    },
    {
      id: 'sentiment', num: '05', title: 'Investor Sentiment & Risk', short: 'Sentiment & Risk', status: 'planned',
      question: 'What are investors concerned about?',
      groups: [
        g('risk', 'Market Risk', ['VIX', 'MOVE', 'Credit Spreads', 'Yield Curve', 'Financial Conditions', 'Credit Conditions', 'Inflation Expectations']),
        g('pos', 'Investor Positioning', ['CFTC Commitments of Traders', 'Leveraged Fund Positioning', 'Asset Manager Positioning', 'Futures Positioning', 'Short Interest']),
        g('sent', 'Market Sentiment', ['Market Breadth', 'Equity Concentration', 'Earnings Expectations', 'Earnings Revisions', 'Investor Surveys']),
      ],
    },
    {
      id: 'opps', num: '06', title: 'Investment Opportunities', short: 'Opportunities', status: 'planned',
      question: 'What investment themes are emerging?',
      matrixColumns: ['Rel. Perf.', 'Valuation', 'Fwd P/E', 'P/B', 'Earn. Yield', 'Div. Yield', 'EPS Rev.', 'Flows', 'Positioning'],
      groups: [
        g('geo', 'By Geography', ['United States', 'Europe', 'China', 'Japan', 'Emerging Markets', 'Brazil'], { type: 'matrix' }),
        g('asset', 'By Asset Class', ['Equities', 'Fixed Income', 'Foreign Exchange', 'Commodities'], { type: 'matrix' }),
        g('sector', 'By Sector', ['Technology', 'Financials', 'Energy', 'Healthcare', 'Industrials', 'Other Sectors'], { type: 'matrix' }),
      ],
    },
    {
      id: 'hf', num: '07', title: 'Hedge Fund Industry', short: 'Hedge Funds', status: 'planned',
      question: 'What is happening in the hedge fund industry?',
      groups: [
        g('ind', 'Industry Overview', ['Global Hedge Fund AUM', 'Industry Flows', 'Fund Launches', 'Fund Closures', 'Performance by Strategy', 'Geographic Allocation']),
        g('strat', 'Strategies', ['Long/Short Equity', 'Global Macro', 'Event Driven', 'Relative Value', 'Fixed Income Arbitrage', 'Quantitative', 'CTA / Managed Futures', 'Multi-Strategy']),
        g('exp', 'Exposure & Positioning', ['Gross Exposure', 'Net Exposure', 'Leverage', 'Long/Short Positioning', 'Sector Exposure', 'Geographic Exposure', 'Short Interest', 'Futures Positioning']),
        g('sl', 'Securities Lending', ['Securities on Loan', 'Utilization', 'Borrow Availability', 'Borrow Fees', 'Hard-to-Borrow Securities', 'Short-Selling Activity']),
      ],
    }
  );
})();
