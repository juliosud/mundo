/* ============================================================
   01 · US Economy: plain-language explanations
   ------------------------------------------------------------
   Shown in the detail panel when a metric is clicked.
   what = what it is / measures · read = how to interpret it
   from a markets and investing point of view. Keep it short.
   ============================================================ */
window.MUNDO = window.MUNDO || {};
MUNDO.explain = Object.assign(MUNDO.explain || {}, {
  /* ---------- Growth ---------- */
  gdp: {
    what: 'Inflation-adjusted growth of everything the US economy produces, quarter over quarter, annualised.',
    read: 'The broadest scorecard of the cycle. Around 2% is trend. Well above that supports earnings and can lift yields. Near zero or negative signals recession risk. It is backward-looking, so markets react to surprises vs. expectations.',
  },
  philly_mfg: {
    what: 'Monthly survey of Philadelphia-area manufacturers: % reporting higher activity minus % reporting lower.',
    read: 'Above 0 = factories expanding, below 0 = contracting. Released mid-month, ahead of most factory data, so it is an early read on goods-sector momentum. Direction and big swings matter more than the exact level.',
  },
  empire_mfg: {
    what: 'The NY Fed\'s monthly survey of New York State manufacturers on current business conditions.',
    read: 'The first manufacturing signal of each month. Above 0 = expansion. It is volatile, so trust it more when Philly Fed moves the same way.',
  },
  philly_svc: {
    what: 'Philly Fed survey of non-manufacturing firms (services, retail, etc.) on their own current activity.',
    read: 'Services are most of the US economy, so this often matters more than factory surveys. Above 0 = expanding. A drop toward or below 0 is an early warning for consumer-driven growth.',
  },
  dallas_svc: {
    what: 'Dallas Fed survey of Texas service-sector firms on current business activity.',
    read: 'Texas is a large, fast-growing economy that is sensitive to energy. Above 0 = expansion. Useful as a second services read alongside Philly Fed.',
  },
  retail: {
    what: 'Monthly change in nominal sales at stores, restaurants and online retailers.',
    read: 'A direct gauge of consumer demand. It is nominal, so compare it with inflation: rising prices alone can lift it. Strong prints support growth and cyclical stocks. Repeated weak months signal consumer fatigue. Often revised.',
  },
  ip: {
    what: 'Monthly change in the physical output of factories, mines and utilities.',
    read: 'Health of the goods economy. Manufacturing is the most informative part. Utilities swing with the weather. Persistent declines tend to show up with weak manufacturing surveys.',
  },
  pce_real: {
    what: 'Monthly change in household spending after removing inflation.',
    read: 'The engine of GDP (about two-thirds). Single negative months are common. A sustained decline is one of the clearest recession signals.',
  },

  /* ---------- Inflation ---------- */
  cpi: {
    what: 'How much the prices of a typical consumer basket rose over the past 12 months.',
    read: 'Includes volatile food and energy, so it swings with oil. Inflation above 2% keeps the Fed cautious, which means higher yields and pressure on bond prices and stock valuations. Markets react most to the monthly core surprise.',
  },
  core_cpi: {
    what: 'CPI excluding food and energy over the past 12 months.',
    read: 'A cleaner read of underlying inflation. Housing (shelter) is its biggest component. A sticky core CPI is what keeps rate cuts away.',
  },
  pce: {
    what: 'The price index behind consumer spending. The Fed\'s official 2% target is set on this measure.',
    read: 'Broader than CPI and usually runs a bit lower. The gap to 2% shows how far the Fed is from its goal.',
  },
  core_pce: {
    what: 'PCE inflation excluding food and energy. The Fed\'s preferred gauge.',
    read: 'This is the number the Fed actually steers by. Falling toward 2% opens the door to cuts (bullish for bonds and stocks). Stuck above it means rates stay higher for longer.',
  },
  ism_mfg: {
    what: 'Monthly survey of US purchasing managers in manufacturing (ISM). The best-known factory indicator.',
    read: 'Above 50 = manufacturing expanding, below 50 = contracting. Markets react strongly to it. Released on the first business day of the month at 10:00 ET, before most other data for that month.',
  },
  ism_svc: {
    what: 'Monthly survey of US purchasing managers in services (ISM): business activity, new orders, employment and deliveries.',
    read: 'Above 50 = services expanding, below 50 = contracting. Services are most of the US economy, so this often says more about growth than the factory PMI. Its prices index is a closely watched early signal for services inflation. Released on the third business day of the month, 10:00 ET.',
  },
  core_pce_3m: {
    what: 'Core PCE inflation over the last 3 months, expressed as an annual rate.',
    read: 'Shows the recent trend faster than the 12-month rate. If it runs above the 12-month rate, inflation is re-accelerating; below, it is cooling. The Fed watches it closely.',
  },
  be5: {
    what: 'The average inflation the bond market is pricing over the next 5 years (nominal yield minus TIPS yield).',
    read: 'Around 2–2.5% = expectations anchored. Rising = markets fear inflation and the Fed may need to stay tight. Falling sharply usually means growth fears. It moves with oil prices.',
  },
  umich1y: {
    what: 'The median inflation that US consumers expect over the next 12 months (UMich survey).',
    read: 'The Fed watches it for signs that inflation psychology is slipping. It is noisy and jumps with gas prices and the news, so focus on sustained moves.',
  },

  /* ---------- Employment ---------- */
  nfp: {
    what: 'Jobs added or lost by employers in the month (thousands).',
    read: 'The most market-moving monthly release. Strong = healthy growth, but it can delay rate cuts (higher yields). Weak or negative = slowdown and a dovish Fed. Revisions are large, so the 3-month trend matters more than one print.',
  },
  unrate: {
    what: 'Share of the labor force that is jobless and actively looking for work.',
    read: 'Low = tight labor market. Watch the rise from its low: an increase of about 0.5 percentage points has historically coincided with the start of recessions (the "Sahm rule").',
  },
  lfpr: {
    what: 'Share of adults (16+) who are working or looking for work.',
    read: 'Higher participation means more labor supply, which eases wage pressure without hurting jobs. An aging population pulls it down over time, so compare it to recent years, not decades ago.',
  },
  ahe: {
    what: 'Year-over-year growth in the average hourly pay of private-sector workers.',
    read: 'Roughly 3–3.5% is usually seen as consistent with 2% inflation. Faster wage growth fuels services inflation and keeps the Fed hawkish. It also supports consumer income and spending.',
  },
  icsa: {
    what: 'New applications for unemployment benefits each week (thousands).',
    read: 'The most timely labor indicator. Low levels = few layoffs. A sustained rise in the 4-week average is one of the earliest recession warnings.',
  },
  ccsa: {
    what: 'People still receiving unemployment benefits (thousands).',
    read: 'Rising continuing claims with flat initial claims means layoffs are low but laid-off workers struggle to find jobs: hiring is slowing.',
  },
  jolts: {
    what: 'Number of open job positions in the US (millions).',
    read: 'Measures demand for labor. More openings than unemployed people = tight market and wage pressure. Falling openings is a gentle way for the labor market to cool. Reported with a 1-month lag.',
  },

  /* ---------- Rates & Fed ---------- */
  ff_target: {
    what: 'The Federal Reserve\'s policy interest rate range, set at FOMC meetings.',
    read: 'The anchor for all US rates. Compare it with core inflation: a policy rate well above inflation = restrictive (slows the economy). Markets trade on the expected path of this rate, which shows up in the 2Y yield.',
  },
  effr: {
    what: 'The actual rate at which banks lend reserves to each other overnight.',
    read: 'It should sit inside the Fed\'s target range. Drifting toward the top of the range can signal tighter liquidity in the banking system.',
  },
  ust2: {
    what: 'Yield on the 2-year US Treasury note.',
    read: 'The market\'s best guess of Fed policy over the next two years. Above Fed Funds = market expects hikes or fewer cuts. Well below = cuts expected. It moves sharply on jobs and inflation data.',
  },
  ust5: {
    what: 'Yield on the 5-year US Treasury note.',
    read: 'Blends expected Fed policy with medium-term growth and inflation views. A key rate for corporate borrowing and car loans.',
  },
  ust10: {
    what: 'Yield on the 10-year US Treasury note. The world\'s benchmark long-term rate.',
    read: 'Drives mortgage rates, corporate borrowing costs and stock valuations (the discount rate). Rising because of strong growth is manageable. Rising because of inflation or deficits pressures stocks, especially growth stocks.',
  },
  ust30: {
    what: 'Yield on the 30-year US Treasury bond.',
    read: 'The long end reflects inflation risk, government deficits and the extra return investors demand for lending long (the term premium). A rising 30Y on fiscal worries can hurt all long-duration assets.',
  },
  s2s10: {
    what: '10-year yield minus 2-year yield, in percentage points.',
    read: 'Negative (inverted) = the market expects the Fed to cut because growth will slow. Inversions have historically come before recessions. The re-steepening that follows, as the Fed cuts, often happens close to the downturn itself.',
  },
  s3m10: {
    what: '10-year yield minus 3-month bill yield, in percentage points.',
    read: 'The recession indicator favoured by Fed research. Inversion has come before most modern US recessions, usually with a lag of 6–18 months. Positive and widening = normal, healthy curve.',
  },
  real10: {
    what: 'The 10-year yield after inflation (TIPS yield). The true cost of long-term money.',
    read: 'Higher real yields pressure growth stocks, gold and other long-duration assets. Falling real yields support them. One of the most important drivers of asset valuations.',
  },
});

// Attach to the registry
(function () {
  (MUNDO.sections || []).forEach((s) => s.groups.forEach((g) => g.metrics.forEach((mt) => {
    if (MUNDO.explain[mt.id]) mt.explain = MUNDO.explain[mt.id];
  })));
})();
