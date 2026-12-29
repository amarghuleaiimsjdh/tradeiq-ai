# Live market-data requirements for automatic Top 5 trades

## What the website currently supports

TradeIQ displays the current official NSE NIFTY 500, NIFTY 50, BANK NIFTY, NIFTY Next 50 and NIFTY Midcap 50 constituent groups, plus a separately labelled starter watchlist. It can rank five evidence-checked BUY/SHORT scenarios and compute mathematical 1:3 entry, stop and target levels from a valid authenticated market-data source.

**A real-time broker/exchange five-minute OHLCV feed has NOT been connected.** The TradingView market quotes widget is a separate, potentially delayed chart and cannot be scraped to generate trade signals. Until approved market candles are available, five blank or NO SIGNAL rows are correct.

## Security and licensing

The GitHub Pages website is publicly accessible. **Never publish passwords, API keys, client secrets, access tokens, cookies, trading account information or private market data in GitHub files, client-side JavaScript or logs.**

Licensed redistribution to a public website is not the same as a broker's private personal-use API permission. Review provider terms and NSE real-time data licensing.

Reference policies:
- https://www.nse.in/static/market-data/real-time-data-subscription
- https://upstox.com/developer/api-documentation/api-usage-policy/
- https://kite.trade/docs/connect/v3/market-quotes/
- https://dhan.co/support/platforms/dhanhq-api/how-can-i-access-live-market-data-through-dhan/

The safe integration choices are (a) a provider licensed for public redistribution and secure backend publisher, or (b) a separate password-protected personal dashboard with private server-side broker OAuth credentials. A private broker feed must not be copied into this public repository unless that use is explicitly permitted.

## Publisher format (illustrative field structure only)

The public placeholder file is data/scanner-feed.json. Do not change its not_connected status to ok without validated, licensable live data.

Each permitted JSON payload needs:

- schema_version: integer 1
- status: "ok" (only for verified feed)
- generated_at: current UTC ISO8601 timestamp
- source: identifying the approved data publisher
- market_data_rights_confirmed: true only with documented public display and analysis rights
- bars_by_symbol: mapping from an NSE ticker to arrays of real day, minute, open, high, low, close and volume fields
- previous_closes: actual last completed session closing price by ticker
- news_checks: optional per-symbol bias (positive/negative/neutral), HTTPS source_url of checked original story, and recent checked_at ISO date

For NSE the complete regular equity session runs 09:15–15:30 IST on exchange trading days. Signals can be calculated after the opening 15-minute range and the first completed 09:30–09:35 candle, through the afternoon (if prices stay fresh). The exact five-minute time fields are minutes from midnight IST: 09:15 -> 555, 09:20 -> 560, 09:25 -> 565, 09:30 -> 570. The opening range uses the 09:15, 09:20 and 09:25 completed candles. A candle STARTING 09:30 is complete at approximately 09:35, so fully candle-confirmed 1:3 setups ordinarily cannot appear exactly at 09:30.

The scanner rejects malformed OHLC, stale publish timestamps, missing previous close, missing opening range and unverified news. This prevents confidently displayed but unsubstantiated calls. The 0–100 ranking is a rules-based checklist score, not a calibrated win probability or guaranteed profit.

## Update schedule

- Universe membership: approximately 08:40 IST weekdays, GitHub Actions best effort.
- Public news: approximately 08:45 and 09:25, then every five minutes 09:30–15:30 weekdays, best effort.
- Browser re-checks published data/news every five minutes while the website is open.
- Market prices will NOT change from those scheduled checks until a permitted live data source actually publishes new verified five-minute candles.

## Account connection still needed

To complete truly hands-free five-stock trading candidates, select a broker or exchange-authorised data service. Examples include Zerodha Kite Connect, DhanHQ and Upstox; fees, permission and public display rights vary. A public static site cannot legally or securely substitute scraping a delayed price widget for this step.

Even after a data connection, fewer than five eligible trades may exist. TradeIQ must show NO TRADE rather than artificially filling five BUY/SELL recommendations.
