# Connect your Groww account privately to TradeIQ's Top 5

**Status: CODE PREPARED, NOT CONNECTED.** Connecting the real personal Groww market feed requires your own Groww paid API subscription, an active short-lived access token, and a machine running the private research bridge. Neither ChatGPT nor GitHub has your Groww broker login. Never send your token, password, TOTP or OTP in this chat.

## Groww official published terms

- API: https://groww.in/trade-api
- Subscription: **₹499 + taxes/month** (check current Groww site before buying). The free trial does **not** include live quotes or historical candles.
- Newer 5-minute candle endpoint: https://groww.in/trade-api/docs/curl/backtesting
- Authentication: https://groww.in/trade-api/docs/curl (some access tokens expire daily at 06:00; follow current official docs).
- Rates: public documentation cites 10 live-data calls/second and 300/minute. The local script intentionally rate-limits candle requests.
- Instruments/symbols: https://groww.in/trade-api/docs/curl/instruments

These resources are not free trading data and have terms which may prohibit publishing or redistributing your private feed on a public site. Therefore TradeIQ intentionally does **not** store personal Groww OHLCV or credentials in this GitHub repository.

## What has been implemented

The zero-order-placement Python module is in **scripts/groww_private_bridge.py**.

- Reads token from the local process environment variable GROWW_ACCESS_TOKEN.
- Uses Groww's official 5-minute historical candles REST endpoint with NSE CASH symbols from the verified NIFTY 500 universe (up to 508 including the starter list is not needed; standard defaults use 508 max, but pick NIFTY500).
- Checks opening-range breakout, session VWAP, previous completed-session close, volume pace, a liquidity guardrail, 0.05–1.5% stop distance, 1:3 target and actual completed 5-minute candle timing.
- Produces **up to five** ranked **TECHNICAL_WATCH_NEWS_UNVERIFIED** records; never guarantees correctness, fabricates missing prices or places real orders.
- Optionally serves the computed result only at http://127.0.0.1:8765/feed on **your own computer**. The public GitHub Pages site can *attempt* to read this local endpoint using its Groww connection control. Browser local-network/CORS security might still block this connection, in which case use the private command-line output or configure a proper private HTTPS service.
- Does not create a public JSON with your personal broker prices. Does not call Groww's trading/order API.

**Attention:** first completed 09:30–09:35 five-minute candle is only usable at about **09:35**. A full NIFTY500 scan can take longer than a few seconds, depending on Groww's rate limits and network latency. This is *not* an instant 09:30 call engine.

## Run on your own computer

1. Open https://groww.in/trade-api, sign into **your own Groww account**, review charges and activate a market-data-enabled plan **only if you choose to pay**.
2. Generate a valid access token using Groww's official account tools. Do not paste it in the chat, issue tracker, repository, website JavaScript, or any public website.
3. Download/clone the public TradeIQ repo to your own computer and open a terminal at the repo root; Python 3.10+ recommended.
4. In that private terminal, set environment variable GROWW_ACCESS_TOKEN to the token (do not save the token into a script). On Windows PowerShell, to avoid echoing the token while typing, an example is:

       $secret = Read-Host "Groww token (local only)" -AsSecureString
       $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
       try { $env:GROWW_ACCESS_TOKEN = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
       finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }

5. Start the service during NSE's regular session, from approximately 09:35 until 15:30 IST (the first 5-minute breakout confirmation is normally available after 09:35):

       python scripts/groww_private_bridge.py --max-symbols 500

   Or do a one-time console scan (outputs **only technical research**, not orders):

       python scripts/groww_private_bridge.py --once --max-symbols 500

6. Open https://amarghuleaiimsjdh.github.io/tradeiq-ai/#scanner and choose **Check private Groww connection**. If browser local-access restrictions block the request, consult http://127.0.0.1:8765/feed directly in your own browser. **This private URL is only usable on the machine running the bridge.**
7. Re-authenticate when Groww's token expires. Groww API fees, exchange permissions and account access remain under your control. To stop the bridge, Ctrl+C. To remove the token from the current PowerShell session, run:

       Remove-Item Env:GROWW_ACCESS_TOKEN

## Why this is not 99.999999% accurate

A high setup score is an internal rule-based ranking, **not a calibrated probability**. Proper validation would require:
- Multi-year out-of-sample backtests and no look-ahead bias.
- Survivorship-bias-correct stock universes, regime and market-hour controls.
- Realistic charges, spreads, partial fills, slippage and stop execution modelling.
- Forward **paper trading** with dated signals, then independent review of hit rate, drawdowns, expectancy and profit factor.
- A separate original-source company news verification system. The current private scanner's output explicitly says NEWS_UNVERIFIED.

Any fewer-than-five signals or NO TRADE results should remain visible rather than forcing false precision. The system is **signals only**: a real user must decide whether and how to trade in Groww.

## Regulatory and data-use note

SEBI, NSE and Groww rules may apply to personal algos and public stock recommendations. A personal private Groww API token **does not automatically grant rights to redistribute market prices** to third-party visitors on a GitHub Pages website. Do not switch the public data/scanner-feed.json file to "ok" on the strength of personal API access alone. For a shared public live website, obtain separately licensed redistribution rights and a secure backend; this is not deployed here.
