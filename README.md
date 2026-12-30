# TradeIQ AI Amar & Trilok

**TradeIQ AI Amar & Trilok** — India-first, free intraday Stock of the Day scanner, long-term research focus list, forex and MCX commodity reference charts, 1:3 calculators, attributed news and educational paper trading. No broker connection.

Website: https://amarghuleaiimsjdh.github.io/tradeiq-ai/

## ONE-LINK automatic NSE trading research dashboard — main homepage

The permanent home link above now opens with **Automatic Intraday Signals** first. When an authorised current-session broker feed is connected on the same device, it shows up to five strongest qualifying NSE technical candidates **without any manually typed stock price**: BUY or SHORT direction, price-derived entry, stop loss, illustrative 1:3 target, risk %, previous-session closing price and % movement, opening-range bounds, VWAP and links to relevant recent company news.

This does NOT provide a guaranteed-profits advisory. Source headlines are shown as context, not automatic bullish/bearish assertions. Signals are labelled as **technical research; news direction unverified**, unless a separate authorised upstream feed supplies validated news checks. Zero qualified setups is an acceptable outcome. Stale and inconsistent candles are rejected, not replaced with simulated quotes.

**One-time activation still needed:** GitHub Pages is static and has **no active licensed NSE live-price feed**. The existing private Groww companion in `scripts/groww_private_bridge.py` scans authorised 5-minute candles and supplies browser-only local values at `http://127.0.0.1:8765/feed`. Authorise the market-data API through your own broker account and run the companion on the device with which you open the public URL; follow `docs/GROWW_PRIVATE_SETUP.md`. Never put tokens/OTP/passwords on the public website, GitHub repo, or chat. The first 09:30 five-minute candle is only complete around 09:35. On a phone, the phone's localhost will not see a companion running on your desktop. Browser and bridge auto-refresh while running; a service, desktop startup routine or authorised hosted broker backend is needed for unattended updates when your device is off.

The public fallback feed (`data/scanner-feed.json`) remains disabled until a provider with lawful **public display/redistribution** permissions supplies it. Regular GitHub Actions updates news reports only; they do not generate real BUY/SELL prices. This distinction is intentional, per NSE market-data terms.



## 09:30 AM Top 6 NSE morning research watchlist

Home page now has **Top 6 stocks to watch at 9:30 AM** above the existing technical scanner. It always shows six monitored research names, but the system differentiates:

- **NEWS WATCH - PRICE UNVERIFIED:** recent attributed stories are available (36-hour article window, last RSS refresh within 24 hours). A mention is never interpreted as a BUY or SHORT signal.
- **BASE WATCH - NO VERIFIED CATALYST:** benchmark NSE research names filled in only when fewer than six have fresh source-attributed stories. No profitable-stock claim.
- **VERIFIED TECHNICAL SETUP:** fresh current-session opening range, VWAP, relative volume, previous close and news verification all pass. Only here does it display BUY/SHORT with entry, stop and the mathematical 1:3 target.

Scheduled headline runs target **08:45, 09:05 and 09:25 IST**, then every five minutes during normal equity hours. GitHub Actions scheduled runs can be delayed or skipped; the browser checks data and news every five minutes. The opening range runs **09:15-09:30 IST**, but a complete 09:30 five-minute bar cannot exist until approximately 09:35. A 09:30 breakout therefore requires a separately verified live broker quote.

The news monitor currently covers 12 specifically tracked NSE companies; the separate NSE universe browser covers 500+ symbols. There is NO licensed real-time NSE quote feed connected to the public website. Neither the exchange nor broker data is silently scraped or redistributed. The optional Groww local bridge needs the owner's independently authorised account/API and local companion, described in docs/GROWW_PRIVATE_SETUP.md.

**No assured-profits claim:** Six research candidates are NOT six predicted winners. If actual prices or verified catalysts are unavailable, their status clearly remains WATCH / WAIT.




## Full NSE market hours & global FX reference scanning (v6)

The equity scanning restriction to 09:30–10:30 IST has been removed. **NSE CASH normal hours are 09:15–15:30 IST on exchange trading days.** Opening-range data is gathered 09:15–09:30; the first completed 09:30–09:35 five-minute candle becomes usable after 09:35. Fresh data can qualify through the afternoon; candidate scores expire when market data becomes stale or the session ends. The browser reloads available approved inputs every five minutes. GitHub's weekday public-news schedule now runs every five minutes 09:30–15:30 IST, best effort (not a guaranteed 5-minute market-data feed). **No intraday signal will be manufactured if the Groww account is not connected.**

The **Forex desk** now has an independent five-minute FX research section for USDINR, EURINR, GBPINR, JPYINR, EURUSD, GBPUSD and USDJPY reference pairs. Global FX spot reference markets generally operate 24 hours a day across the working week (with venue/broker exceptions), **not according to the NSE stock timetable**. The scanner uses completed, current UTC-stamped, five-minute OHLC candles from user-imported permitted CSV or a separately licensed feed, and checks a previous-20-bar breakout, SMA trend and ATR14 stop-loss; a **1:3 target is only mathematical**. Download the CSV template directly in Forex. An empty/stale feed displays NO SIGNAL. TradingView's embedded FX charts do not automatically supply prices to the scanner.

**Groww's own help centre says currency trading is currently not supported**, and Groww's Trading API currently lists CASH/FNO support, not Forex. Therefore the personal Groww API adapter does not power the Forex desk. Indian residents must only trade foreign exchange through permitted, appropriately authorised channels and instruments in accordance with RBI/FEMA rules. Global spot reference market hours do not imply that an offshore platform or CFD is permitted.

## Groww private market-data adapter (v5)

The user trades with **Groww**, whose official paid trading API provides current quote data and five-minute historical candles (see https://groww.in/trade-api and https://groww.in/trade-api/docs/curl/backtesting).

**IMPORTANT STATUS: the live Groww account has not been authenticated or connected.** The public GitHub Pages site continues to show NO SIGNAL until a valid feed is connected. There is no basis to claim 99.999999% accuracy or any guaranteed profits.

TradeIQ now includes a **private, localhost-only research companion** at scripts/groww_private_bridge.py; it uses an access token supplied privately via the machine's GROWW_ACCESS_TOKEN environment variable. It scans NIFTY 500 5-minute OHLCV for *technical* breakout scenarios, calculates hypothetical BUY/SHORT entry, stop and 1:3 target, and returns up to five technical watch candidates only after fresh completed market candles. **Company news is not independently verified by this private technical bridge.**

For Windows, download/clone the repo and use scripts/start_groww_scanner.cmd, which opens a hidden-token PowerShell prompt and runs the local companion if Python is installed. For setup, market-data fees and privacy requirements, read **docs/GROWW_PRIVATE_SETUP.md**. The website's Groww connector badge only turns active if the local companion is running and the browser permits the localhost request. Browser security restrictions may block it. This is a research-only tool; it contains **no broker order-placement calls**.

Groww's API access is published at ₹499 plus taxes per month; its free trial does not include live/historical market candles. We have not subscribed on the user's behalf and have not accessed the user's brokerage credentials. Any personal API usage must comply with Groww's terms. A private broker account's market data must not be published to public data/scanner-feed.json without redistribution rights.

## Expanded intraday universe & Top 5 setup status (v4)

The intraday scanner uses data/universe.json to follow five official public NSE index constituent files: **NIFTY 500, NIFTY 50, BANK NIFTY, NIFTY Next 50 and NIFTY Midcap 50**. Its curated STARTER group is shown separately and is **not** a verified index-membership list. Overlap is deduplicated: the latest refresh on 29 December 2026 included 508 unique NSE ticker symbols, including 500 NIFTY 500 constituents, 50 NIFTY 50, 14 BANK NIFTY, 50 Next 50 and 50 Midcap 50 constituents (group counts overlap). Updates can change the total. The official membership refresh is scheduled near 08:40 IST Mon–Fri using scripts/fetch_universe.py and the dedicated universe-update workflow.

On opening the scanner, Top 5 shows up to five strongest **checklist-qualified** current-session BUY or SHORT setups, in rank order, with **Entry, Stop and mathematical 1:3 Target**. The panel shows five **NO SIGNAL** placeholders when no sufficiently fresh and verified market data is connected. It never fabricates five recommendations to fill a list, and it may legitimately show fewer than five qualified setups. Intra-session news and user-supplied snapshots are checked every five minutes while the website is open. This is not a calibrated trade-success prediction.

**Automatic execution-grade data remains a missing integration.** The placeholder data/scanner-feed.json is intentionally not_connected; a secure authorised provider must deliver complete 5-minute OHLCV, previous close and verified news checks. To connect live data safely without publishing private broker credentials or violating public-market-data display rights, see docs/MARKET_DATA_CONNECTION.md. The earliest fully confirmed 09:30 five-minute bar typically completes about **09:35 IST**, so an exact 09:30 trade-ready list based on closed 09:30 bars is not technically possible.

## Stock of the day, long-term research, forex and commodities (v3)

**Intraday Stock of the Day (Full-session scanner)**: Identifies ONE highest-ranked 09:30–15:30 IST BUY or SHORT research candidate only when fresh manual/CSV prices, opening-range breakout, VWAP, previous close, volume guardrail and checked news stance all pass. Otherwise: **No verified Stock of the Day**. A ranking score is not win probability. Intraday research universe: official NIFTY 50, BANK NIFTY, NIFTY Next 50, NIFTY Midcap 50, plus an additional starter watchlist; verified membership and publish dates appear in data/universe.json. This does NOT include every stock on NSE.

**Long-term investor desk (Long-term stock research)**: Ranks those 12 stocks using 200+ historical daily OHLC bars, SMA50/SMA200 trend, 50-session support reference, P/E, ROE, debt/equity, sales and profit growth, free cash flow, verified source URL and financial data age. The user imports daily prices via Stock research and records dated financial reports from company/stock-exchange filings. Only complete, recent, source-checked research qualifies for a top focus stock. Bank and financial-sector accounting and peer comparisons need independent review. The 1:3 level is illustrative risk math, NOT a return estimate.

**Forex desk**: Five-minute OHLC CSV technical research for seven reference pairs, plus TradingView reference charts and LONG/SHORT 1:3 risk planning on user-entered actual contract inputs. A spot reference chart is not a broker-executable contract. Indian residents must follow RBI-permitted forex channels and purposes.

**Commodity desk**: MCX reference futures charts for gold, silver, crude oil, natural gas and copper, plus LONG/SHORT 1:3 planning. Verify contract month, exact lot/multiplier, tick value, required margin and expiry with the exchange/broker. Displayed reference charts are neither a licensed quote API nor execution instructions.

**No guarantees**: This website does NOT auto-discover profitable stocks, certify a definite winner, project a success probability, scrape paid/exchange prices or execute live orders. Missing data means no qualified pick. The manual/CSV research tools need no paid subscription; inputs are stored locally in the browser.


## Five-minute intraday watchlist refresh (visibility fix)

The **Morning intraday scanner now displays the official NIFTY 500, NIFTY 50, BANK NIFTY, Next 50 and Midcap 50 universe, plus additional labelled starter symbols**, with a provider chart link and a company news link even if the user has not imported any prices. The cards are pre-rendered into the static HTML, so there is no blank results table solely because price inputs have not arrived.

- When the page is open, a JavaScript timer checks saved snapshots and **reloads the latest published public news feed every five minutes**; the UI shows time since the last check and a countdown. Price-data validation is recalculated every minute to expire stale candidates.
- The site shows a **separate TradingView Market Quotes widget** previewing a limited subset of NIFTY symbols, while every scanned stock has its own provider chart link. The widget has provider-controlled timing, availability and latency; TradeIQ does not read its quote values.
- GitHub Actions is scheduled to collect company-news headline links at roughly 08:45, 09:25, and then **every five minutes from 09:30 to 15:30 IST on weekdays**. GitHub Actions is best effort, may skip/delay scheduled runs, and does not guarantee a published news update at every interval.
- The timer **cannot produce live or five-minute NSE trading prices** by itself. For automatic price-driven shortlist updates, an appropriately licensed broker/exchange API and secure server integration would be necessary. The current free static GitHub Pages version supports manually entered broker snapshots or separately imported licensed OHLCV CSV, never fabricated quotes or win probabilities.
- An embedded chart or watchlist might show delayed exchange prices. Use the broker's executable price to confirm a real market entry, stop and risk limits.

## Full-session intraday workflow (09:15–15:30 IST)

1. Open the website: the **Morning intraday scanner** is now the home page. Read the IST session indicator and market direction.
2. Upload your own, authorized **5-minute intraday OHLCV CSV** covering 09:15, 09:20, 09:25 and 09:30+ (columns: `Symbol,Datetime,Open,High,Low,Close,Volume,PrevClose`). `PrevClose` is needed unless historical daily CSV was separately imported under Stock research.
3. Alternatively, open the selected broker chart and manually enter observed price, 09:15–09:30 opening high/low, VWAP, previous close, volume ratio and **your verified news direction**.
4. The scanner ranks **both BUY and SHORT candidates** by observed opening-range confirmation, VWAP, previous close, volume pace, imported daily trend, manual NIFTY direction and verified news stance. News headlines do not automatically determine sentiment.
5. A trade checklist passes only with timely data (current session, latest 15 minutes), a confirmed opening-range breakout, acceptable stop distance, volume and verified news. A mathematical **1:3** entry/stop/target is shown on either side; risk and potential reward do not predict win rate or fill quality.

**Important:** On GitHub Pages there is **no licensed automatic NSE intraday quote feed**. The site NEVER invents automatic stock picks. If prices are missing or stale it explicitly displays **no trade-ready candidate**. The user must supply legally obtained input. Google News RSS headline links are fetched best-effort in scheduled GitHub Actions; feed availability can vary and publication times are shown. Market news is not an execution signal.

## Features

- New responsive morning intraday scanner with top long/short candidates, 0–100 **setup checklist score (not win probability)**, mathematically calculated 1:3 levels, daily-context integration, news checks, short-side planning and CSV/manual market data input.
- Public headline link monitor for 12 companies, attributed to linked publishers, best effort updates near 08:45 and 09:25, then every 5 minutes from 09:30 through 15:30 IST weekdays. No headline sentiment is invented.

- Responsive dark dashboard; 12 NSE stock watchlist in the older Overview page; NIFTY 50 and BANK NIFTY third-party TradingView embeds (quotes may be delayed/unavailable).
- Optional *user-provided authorized* historical daily CSV import for local charts, SMA20, SMA50, Wilder RSI14, Wilder ATR14, 20-day support/resistance and source-date warnings.
- Long-only ₹100,000 virtual paper account, manually entered hypothetical prices, cash and holding validation, cost-basis accounting, realized P&L.
- Journal saved in localStorage, exported as CSV or backed up/restored as JSON.
- Risk/reward and cash- and risk-capped position sizing calculators.
- Scheduled morning plus intraday news/report workflow approximately **08:45 and 09:25, then every 5 minutes 09:30–15:30 IST Mon–Fri**, also manual `workflow_dispatch`. GitHub may delay or skip scheduled runs. The generator checks authorized input and *never invents* prices or trades.
- About, Contact, Privacy and Risk Disclaimer pages. No payments, ads, trackers, account creation, real trading or promises.

## Free deployment

Static site is in the repository root with `index.html`. GitHub Pages deployment workflow is `.github/workflows/jekyll-gh-pages.yml` (a plain static upload workflow despite its historic filename). In GitHub **Settings → Pages → Build and deployment**, choose **GitHub Actions** if not already enabled. On main-branch push, the workflow can deploy the site. If the connection cannot change repository settings, the owner must enable this one setting.

## Run locally and test

```sh
python -m http.server 8000
# open http://localhost:8000/
node --test tests/test_calc.cjs
python -m unittest discover -s tests -p 'test_*.py' -v
python scripts/generate_report.py
node --test tests/test_scanner.cjs tests/test_longterm_markets.cjs
python scripts/fetch_news.py # optional: needs network and can leave unavailable status
```

No npm install, paid services or third-party Python packages are required. Optional news refresh needs network access; live market quotes require properly licensed market input.

## Daily report and source permissions

The report also runs when its logic or approved CSV inputs are pushed to `main`, and can be started manually. The report script reads `data/prices/SYMBOL.csv` **only** if `data/sources.json` has verifiable permissions for public redistribution. See `data/prices/README.md` for CSV schema and rights metadata. This is intentional: NSE official historical market data and Yahoo/yfinance data are not automatically cleared for public commercial redistribution. **Do not falsely mark unlicensed feeds as authorized.**

A default run writes `data/report.json` with `status: "unavailable"` and empty prices, rather than a fake market report. Missing and stale data are transparently displayed. Users may import their own historic data directly into their browsers without publishing it.

GitHub Actions runs are best effort and may be late or skipped. For manual execution: **Actions → TradeIQ AI morning research brief → Run workflow**. GitHub Actions job needs `contents: write` to push `data/report.json` to main; the YAML scopes this permission, but repository Actions policy must allow it. The Pages publish workflow triggers on the subsequent commit.

### Data workflow limitations

- TradingView widget market quotes cannot be extracted or used as a market-data API.
- Morning report is non-advisory historical commentary, not stock recommendations.
- **09:30–15:30 IST long/short candidate ranking is implemented**, but it requires imported or manually observed session prices; it is not an automated licensed live-price stock recommendation service.
- News headline links are collected from Google News RSS where reachable, with source attribution and publication times. They are not validated as true or bullish/bearish until you check the publisher. For recommendations to others or commercialization, seek applicable SEBI/legal and exchange-licensing review first.
- Browser clearing loses local journal unless exported. Paper prices are manually entered and not real execution prices. Taxes, slippage, fees and corporate actions are not modelled.

## Project structure

- `index.html` — single-page site with accessible hash-based pages.
- `assets/style.css`, `assets/app.js`, `assets/calc.js` — legacy dashboard and independently testable calculation engine.
- `assets/scanner.css`, `assets/scanner-ui.js`, `assets/scanner-core.js` — morning intraday user interface, ranker, CSV parsing and pure long/short calculation routines.
- `assets/longterm-core.js`, `assets/longterm-ui.js` — long-term quality-gated research focus and rankings.
- `assets/markets-core.js`, `assets/markets-ui.js`, `assets/expanded.css` — forex and MCX reference views, risk math and responsive styling.
- `tests/test_longterm_markets.cjs` — quality-gate and forex/commodity risk math tests.
- `scripts/fetch_news.py`, `data/news.json` — best-effort recent attributed public headline links, no automatic sentiment labels.
- `data/report.json`, `data/sources.json`, `data/prices/` — transparent report status and opt-in licensed daily input.
- `scripts/generate_report.py` — deterministic report generator.
- `tests/` — JS and Python automated arithmetic, indicators, and edge-case tests.
- `.github/workflows/` — Pages deployment and scheduled report.

## Safety

TradeIQ AI is for education and paper trading only. It is **not** a registered research analyst, investment adviser or broker service. No investment recommendation or implied profit guarantee is made. The beta should be reviewed for applicable SEBI, exchange and data-provider rules before any personalized, paid, security-specific research or broker execution service.

## Founder contact

For feedback: https://github.com/amarghuleaiimsjdh/tradeiq-ai/issues/new — never post personal or financial credentials.

## Compliance and provider references

- [NSE market-data use & sharing policy](https://www.nseindia.com/static/market-data/nse-data-policy) — verify rights for any published price data.
- [NSE real-time market data subscription](https://www.nse.in/static/market-data/real-time-data-subscription).
- [SEBI Investor: Research Analysts](https://investor.sebi.gov.in/research_analyst.html) — analyst recommendations can involve registration and disclosures.
- [GitHub Actions schedule limitations](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) — time-based jobs can be delayed or dropped.

- [RBI Forex FAQ](https://www.rbi.org.in/scripts/FS_FAQs.aspx?Id=146): eligible transactions and authorised channels.
- [MCX datafeed](https://www.mcxindia.com/technology/datafeed): exchange market data display rights and authorised feeds.
