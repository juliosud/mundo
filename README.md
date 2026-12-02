# MUNDO
## Global Financial Markets Monitor

> Living document. This is the vision, scope and roadmap for MUNDO. Update it as the idea evolves.

---

## Status

| Phase | Scope | Status |
|---|---|---|
| **Phase 1** | App scaffold, navigation, all 7 sections as structured watchlists | ✅ Done |
| **Phase 1a** | **01 · United States Economy**: full layout with metric metadata (source, series ID, frequency, units, benchmark) | ✅ Done |
| **Phase 2** | Real data for the US section from FRED (28 metrics + 3M bill for the curve) | ✅ Done |
| **Phase 2b** | Charts: sparklines, history chart in the detail panel, yield curve (now / 1M / 1Y ago) | ✅ Done |
| **Phase 2c** | **100% FRED rule**: ISM PMIs (licensed, not on FRED) replaced by regional Fed surveys (Philly Fed, Empire State, Dallas Fed). No hand-entered or scraped data | ✅ Done |
| **Phase 2d** | ISM Manufacturing and Services PMIs on the US page: headline value from ISM's own press releases (personal-use exception to the data rule), history in `data-src/ism.json`, expected release date in the calendar | ✅ Done |
| **Phase 3** | Online at https://juliosud.github.io/mundo/ · installable on phone · data refresh twice a day on weekdays (GitHub Actions) | ✅ Done |
| **Phase 4a** | **04 · Asset Performance** through a Brazilian client lens: A. Global Pulse · B. Brazil Monitor · C. Global Drivers · D. Commodities · E. Volatility & Credit · Movers · Performance. 49 of 73 instruments live (FRED + Banco Central do Brasil + Tesouro Nacional) | ✅ Done |
| **Phase 4g** | **03 · Performance** rebuilt as a tile mosaic (finviz-style): five groups, 01 Equities · 02 Fixed Income · 03 Foreign Exchange · 04 Commodities · 05 Volatility. Tiles are shaded by the latest move (monthly series: 1M) with a 1-year line. Brazil DI rate (CDI, BCB SGS 4389) added. 15 of 20 instruments live | ✅ Done |
| Phase 4b | Market-data provider (official API) for what is still missing: Ibovespa, Russell 2000, MSCI World, MSCI EM (on hold), gold, MOVE. Daily (not monthly) copper, soybeans and iron ore | ⏳ Next |
| **Phase 4c** | **01 · Economy** merges the old 01 (US) and 02 (Global) pages, with a **United States / Brazil / Europe** toggle. Brazil: BCB SGS (IBC-Br, IPCA, PNAD, Selic, fiscal) + Tesouro yields. Europe: FRED (GDP, HICP, ECB rate, Bund) + PTAX EUR/USD. Sections renumbered: 02 Capital Flows, 03 Asset Performance, 04 Sentiment, 05 Opportunities, 06 Hedge Funds | ✅ Done |
| **Phase 4d** | **AI analysis** of the US economy (Claude): headline, cycle, themes (what + why), Fed, conflicting signals, risks, Brazil implications, what to watch. Runs **only when explicitly requested** (~$0.18 per run): GitHub → Actions → Refresh data & deploy → Run workflow → tick "Run the AI analysis", or a commit whose message contains `[run-analysis]`. Every other refresh keeps the published analysis, and the API key is not passed to it | ✅ Done |
| **Phase 5a** | **02 · Capital Flows** (US ↔ Brazil): FDI and foreign portfolio flows into Brazil (equities, debt, funds; monthly + 12m sums), international reserves (BCB SGS); Fed custody holdings for foreign official accounts, federal debt held by foreigners, money market fund assets (FRED). Not connected yet: BCB FX flow (fluxo cambial), B3 foreign flows, TIC holdings by country, global fund flows (EPFR/IIF, paid) | ✅ Done |
| **Phase 4e** | **Economy › Brazil rebuilt** in seven sections (Growth · Labor · Inflation · Monetary Policy · Fiscal · Financial Conditions · External), core indicators on top and the rest under "Show more". New official sources: **IBGE SIDRA API** (GDP, industry, retail, services, IPCA-15, PNAD employment and real wages) and **BCB Focus survey** (Olinda Expectativas API: IPCA 12m ahead, year-end Selic). Real policy rate calculated from Selic and Focus IPCA. CAGED, services IPCA, effective Selic, nominal result, net debt, credit, household default, current account, trade balance from BCB SGS. DI futures not connected (B3 licensed; Tesouro ~1Y shown instead) | ✅ Done |
| **Phase 4f** | **AI brief v2, US and Brazil** (`scripts/analyse.mjs us br`): written for a prime broker covering Brazilian institutional clients. Two Claude calls per region: (1) web search for recent context the data can't show (central-bank decisions, market pricing, consensus, upcoming dates, news), (2) a short brief from the official data + those notes: headline, regime, the reading (what + why), warnings, what's expected, talking points for Brazilian clients, terms, sources. Still runs **only when explicitly requested** | ✅ Done |
| Phase 5 | Fill in sections 04, 05, 06. Euro-area unemployment via Eurostat API. AI brief for Europe | ⏳ |
| Later | SEP / dot plot, alerts, notes per metric, "what changed today" view | 💡 Ideas |

**Perspective:** built from the US for Brazilian institutional clients, so everything is read through a **US ↔ Brazil** lens.

**Section 04 priority core:** quality over breadth. Connect these before anything else:

| Priority | Instruments | Status |
|---|---|---|
| Global rates | UST 2Y, 10Y, 30Y | ✅ |
| Dollar | DXY (or broad USD), USD/BRL | ✅ DXY (computed from BCB PTAX, labelled) · ✅ USD/BRL (same-day PTAX after 13:30 Brasília) |
| Brazil | Ibovespa, DI futures, Brazil 10Y, Brazil CDS | ✅ Brazil 10Y · ❌ Ibovespa, DI futures (LTN proxy shown), CDS |
| Equities | S&P 500, Nasdaq 100, STOXX 600, Nikkei 225, CSI 300 | ✅ S&P, Nasdaq 100, Nikkei · ❌ STOXX 600, CSI 300 |
| Commodities | Iron ore, Brent, WTI, copper, gold, soybeans | ✅ Brent, WTI · ✅ iron ore, copper, soy (monthly only) · ❌ gold |
| Risk | VIX, US HY spreads | ✅ |

**Data rule:** every value comes from an official API or official open-data file. **No hard-coded, hand-entered or scraped data.** A missing value shows as `—` / "Not connected". Sources today: **FRED** (St. Louis Fed), **Banco Central do Brasil** (SGS: USD/BRL PTAX, Selic · PTAX API: daily EUR, GBP, JPY, CHF, CAD, AUD fixings and a DXY computed with ICE's formula) and **Tesouro Nacional open data** (Tesouro Direto yields: LTN, NTN-F, NTN-B). Sections 02, 03, 05–07 are still placeholders.

---

## Running it

1. **Refresh the data:** `npm run fetch` (needs Node.js and a FRED API key in `.env`). This writes `data/us.js`.
2. **Open** `index.html` in a browser. There's no build step. The top-right pill shows when the data was last downloaded.

### Setup (one time)
- Node.js LTS (installed in `%LOCALAPPDATA%\Programs\nodejs`)
- `.env` file in the project root containing `FRED_API_KEY=...`. Get a free key at fredaccount.stlouisfed.org. **`.env` is git-ignored. Never put the key in code.**

```
mundo/
├── index.html              App shell (top bar, sidebar, main view, detail drawer)
├── css/styles.css          Theme + layout (desktop-first, mobile breakpoints)
├── js/
│   ├── sections/us.js      01 · US Economy: metric registry (metadata + FRED settings)
│   ├── sections/us-explain.js  Plain-language "What it is / How to read it" per metric
│   ├── sections/br.js      01 · Economy › Brazil (BCB SGS + Focus, IBGE SIDRA, Tesouro)
│   ├── sections/eu.js      01 · Economy › Europe (FRED + PTAX)
│   ├── sections/economy-layout.js  Economy colors (good/bad per indicator) and themed top strip
│   ├── sections/flows.js   02 · Capital Flows (BCB balance of payments + FRED)
│   ├── sections/assets.js  03 · Asset Performance: the five groups, sources, explanations
│   ├── sections/others.js  02, 03, 05–07: structured outlines (names only, metadata TBD)
│   ├── ui.js               Rendering components (tables, KPI strip, charts, drawer)
│   └── app.js              Merges data into the registry, routing, drawer, clock
├── data/
│   ├── us.js               GENERATED by `npm run fetch`. Do not edit
│   └── assets.js           GENERATED by `npm run fetch`. Do not edit
├── scripts/fetch-fred.mjs  Downloads every FRED series the US registry asks for
├── package.json            `npm run fetch`
└── .env                    FRED_API_KEY (private, git-ignored)
```

### How the data flows
```
js/sections/us.js (what to fetch) ──► scripts/fetch-fred.mjs ──► FRED API
                                                │
                                                ▼
                                   data/us.js ──► app.js merges ──► screen
```
- The **registry** (`js/sections/us.js`) is the single source of truth. Both the browser and the fetch script read it. To add a FRED metric, add a record with a `fred` setting and run `npm run fetch`.
- FRED does the conversions itself. Each metric chooses one with `units`: `lin` = value as published, `pc1` = % change vs. a year ago (CPI, PCE, wages), `pch` = % change vs. last period (retail sales, IP), `chg` = change in level (payrolls).
- History kept: 10 years for every series (data/us.js ≈ 620 KB). The detail panel chart has a 3M · 6M · 1Y · 2Y · 5Y · 10Y toggle (default 1Y) and a hover readout. Table sparklines show 1Y (daily), 2Y (weekly), 3Y (monthly) or 5Y (quarterly).
- **Exception (personal use, decided by the owner):** the ISM Manufacturing PMI is licensed and on no API. Its headline value is read from ISM's own monthly press release titles on PR Newswire (`scripts/fetch-fred.mjs`, `ismScrape`), with sanity checks. History is kept in `data-src/ism.json` (committed, grows every run on the PC; fallback when the site is unreachable). Values are as first published. Everything else stays on official APIs / open-data files.

### Metric record
```js
{
  id: 'core_pce',
  name: 'Core PCE',
  unit: '% YoY',
  freq: 'Monthly',
  source: 'BEA',
  series: 'PCEPILFE',                      // shown in the UI, linked to FRED
  fred: { id: 'PCEPILFE', units: 'pc1' },  // how to fetch it
  dp: 1,                                   // decimals shown
  ref: 2,                                  // reference line on the chart
  benchmark: "2% — Fed's inflation target",
  note: "PCE excluding food and energy, year-over-year.",
  // filled at runtime from data/us.js. Never typed here.
  value: null, previous: null, period: null, history: null
}
```

---

## Purpose

MUNDO is a personal dashboard for watching financial markets.

It brings together the things I want to track to understand global markets: economic indicators, financial metrics, market prices, capital flows and investor positioning.

The application is a visual version of my mental framework for understanding the financial world.

It should help me answer:

1. What is happening in the economy?
2. What is happening in global markets?
3. Where is capital flowing?
4. Which assets are performing well or poorly?
5. What are investors concerned about?
6. What investment themes are emerging?
7. What is happening in the hedge fund industry?

## Main Navigation: six sections

> Since Phase 4c, the old 01 (US Economy) and 02 (Global Economy) are one section: **01 · Economy** with a United States / Brazil / Europe toggle. The outline below keeps the original numbering for reference.

### 01. UNITED STATES ECONOMY ✅ live (FRED)

**Economic Growth:** Real GDP · ISM Manufacturing & Services PMIs (from ISM's press releases) · Philly Fed & Empire State Manufacturing · Philly Fed & Dallas Fed Services · Retail Sales · Industrial Production · Consumer Spending

**Inflation:** Headline CPI · Core CPI · Headline PCE · Core PCE · Inflation Expectations

**Employment:** Nonfarm Payrolls · Unemployment Rate · Labor Force Participation · Average Hourly Earnings · Initial Jobless Claims · Continuing Jobless Claims · Job Openings

**Interest Rates & Federal Reserve:** Federal Funds Rate · Effective Federal Funds Rate · UST 2Y / 5Y / 10Y / 30Y · 2Y–10Y Spread · 3M–10Y Spread · Real Yields · FOMC Meetings

### 02. GLOBAL ECONOMY
Organised by region and country.

- **Europe:** GDP · CPI/HICP · Unemployment · Manufacturing PMI · Services PMI · ECB Rate · German Industrial Production · German Bund Yields
- **China:** GDP · Manufacturing PMI (NBS & Caixin) · Services PMI · Industrial Production · Retail Sales · Fixed Asset Investment · CPI · PPI · Exports & Imports · PBOC Rates
- **Japan:** GDP · CPI · Unemployment · Industrial Production · Tankan · BOJ Rate · Wage Growth · USD/JPY
- **Brazil:** GDP · IPCA · Unemployment · Selic · Industrial Production · Retail Sales · USD/BRL · Ibovespa · Fiscal Balance · Government Debt
- **Geopolitics:** US–China · Middle East · Russia–Ukraine · Taiwan · Trade Policy & Tariffs · Sanctions · Elections · Energy Security

### 03. CAPITAL FLOWS
- **Asset Allocation:** Global Equity / Bond / Money-Market Fund Flows · Cash Allocations · DM vs EM
- **Regional Flows:** US · Europe · Japan · China · India · Brazil · EM
- **Sector Flows:** the 11 GICS sectors
- **Fixed Income Flows:** Govt · IG · HY · EM Debt · Short Duration · Long Duration

### 04. PERFORMANCE ✅ live · global markets, essential indicators (15 of 19 instruments, end of day)
- **01 Equities** (US · Brazil): S&P 500 · Nasdaq 100 · Russell 2000 · VIX · Ibovespa
- **02 Fixed Income** (US · Brazil): US 10Y · US 2Y · Brazil 10Y · Brazil DI Rate
- **03 Foreign Exchange** (Global currencies · Brazil): DXY · EUR/USD · USD/JPY · USD/BRL
- **04 Commodities** (Global benchmarks): Brent · Gold · Copper · Soybeans · Iron Ore
- **05 Volatility** (Global risk): MOVE

### 05. INVESTOR SENTIMENT & RISK
- **Market Risk:** VIX · MOVE · Credit Spreads · Yield Curve · Financial Conditions · Credit Conditions · Inflation Expectations
- **Investor Positioning:** CFTC COT · Leveraged Funds · Asset Managers · Futures Positioning · Short Interest
- **Market Sentiment:** Breadth · Equity Concentration · Earnings Expectations · Earnings Revisions · Investor Surveys

### 06. INVESTMENT OPPORTUNITIES
Themes by **Geography** (US, Europe, China, Japan, EM, Brazil), **Asset Class** (Equities, FI, FX, Commodities) and **Sector** (Tech, Financials, Energy, Healthcare, Industrials, Other).

For each theme, monitor: Relative Performance · Valuations · Forward P/E · P/B · Earnings Yield · Dividend Yield · Earnings Revisions · Capital Flows · Positioning

### 07. HEDGE FUND INDUSTRY
- **Industry Overview:** AUM · Flows · Launches & Closures · Performance by Strategy · Geographic Allocation
- **Strategies:** L/S Equity · Global Macro · Event Driven · Relative Value · FI Arb · Quant · CTA · Multi-Strategy
- **Exposure & Positioning:** Gross · Net · Leverage · L/S Positioning · Sector · Geographic · Short Interest · Futures
- **Securities Lending:** On Loan · Utilization · Borrow Availability · Borrow Fees · Hard-to-Borrow · Short-Selling Activity

---

## Design & UX

Inspired by professional terminals such as Bloomberg and TradingView.

- Dark navy/black background, compact layout, subtle panel borders
- Professional typography; monospaced numbers
- Clear tables, charts and historical trends
- Restrained green / red / amber / blue indicators
- Information-dense but readable
- **Desktop first.** Mobile shows the same sections in an adapted layout.

### Metric presentation
Each metric should eventually show: latest value · previous value · change · historical trend · benchmark · observation period · data frequency.

---

## Current scope (Phase 1)

Build the visual structure and organisation. It should work as a **structured financial metrics watchlist**.

**Out of scope for now:** data integrations, API providers, backend, databases, AI analysis, automated recommendations, complex workflows.

---

## Open questions / ideas backlog
- Data providers for sections 02–07: FRED has some (ECB rate, Bund, USD/JPY, USD/BRL, VIX, credit spreads). Others need more sources.
- Should the 2s10s and 3m10y spreads show in bp (they are % points on FRED)?
- FOMC decision dates in the release calendar come from the Federal Reserve Board's official calendar feed (federalreserve.gov/json/calendar.json). Still to add: decision history and the dot plot / SEP.
- Add a per-metric notes field for my own commentary.
- Add a "what changed today" view across all sections.

### Future: storage (Supabase)
For now, data lives in plain files (`data/us.js`) that each fetch overwrites, which is enough for a personal dashboard. If we outgrow that, **Supabase** (hosted Postgres) is the planned option. Triggers to switch:
- Keeping long history or past vintages (e.g. GDP before and after revisions)
- Data from many providers / sections 02–07, too big for one file
- Personal notes, alerts or saved layouts that need to be saved from the app itself
- Using MUNDO from several devices with user-specific state

The switch should be small: the fetch script writes to Supabase instead of `data/us.js`, and `app.js` reads from there. The registry and UI stay the same.
