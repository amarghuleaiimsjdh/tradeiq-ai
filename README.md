# TradeIQ AI

**India-first, free educational market research and virtual paper trading. No broker connection.**

Website: https://amarghuleaiimsjdh.github.io/tradeiq-ai/

## Features

- Responsive dark dashboard; 12 NSE stock watchlist; NIFTY 50 and BANK NIFTY third-party TradingView embeds (quotes may be delayed/unavailable).
- Optional *user-provided authorized* historical daily CSV import for local charts, SMA20, SMA50, Wilder RSI14, Wilder ATR14, 20-day support/resistance and source-date warnings.
- Long-only ₹100,000 virtual paper account, manually entered hypothetical prices, cash and holding validation, cost-basis accounting, realized P&L.
- Journal saved in localStorage, exported as CSV or backed up/restored as JSON.
- Risk/reward and cash- and risk-capped position sizing calculators.
- Scheduled report generator at approximately **08:45 IST Mon–Fri** (`03:15 UTC`), also manual `workflow_dispatch`. The generator checks authorized input and *never invents* prices or trades.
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
```

No npm install, data API, paid services or Python third-party dependencies are required.

## Daily report and source permissions

The report also runs when its logic or approved CSV inputs are pushed to `main`, and can be started manually. The report script reads `data/prices/SYMBOL.csv` **only** if `data/sources.json` has verifiable permissions for public redistribution. See `data/prices/README.md` for CSV schema and rights metadata. This is intentional: NSE official historical market data and Yahoo/yfinance data are not automatically cleared for public commercial redistribution. **Do not falsely mark unlicensed feeds as authorized.**

A default run writes `data/report.json` with `status: "unavailable"` and empty prices, rather than a fake market report. Missing and stale data are transparently displayed. Users may import their own historic data directly into their browsers without publishing it.

GitHub Actions runs are best effort and may be late or skipped. For manual execution: **Actions → TradeIQ AI morning research brief → Run workflow**. GitHub Actions job needs `contents: write` to push `data/report.json` to main; the YAML scopes this permission, but repository Actions policy must allow it. The Pages publish workflow triggers on the subsequent commit.

### Data workflow limitations

- TradingView widget market quotes cannot be extracted or used as a market-data API.
- Morning report is non-advisory historical commentary, not stock recommendations.
- Intraday data and trading signals from 09:45–10:30 IST are **not implemented**.
- No email/news feed is claimed. For reliable stock-specific advisories or commercialization, seek Indian SEBI/legal and exchange-licensing review first.
- Browser clearing loses local journal unless exported. Paper prices are manually entered and not real execution prices. Taxes, slippage, fees and corporate actions are not modelled.

## Project structure

- `index.html` — single-page site with accessible hash-based pages.
- `assets/style.css`, `assets/app.js`, `assets/calc.js` — UI and independently testable calculation engine.
- `data/report.json`, `data/sources.json`, `data/prices/` — transparent report status and opt-in licensed daily input.
- `scripts/generate_report.py` — deterministic report generator.
- `tests/` — JS and Python automated arithmetic, indicators, and edge-case tests.
- `.github/workflows/` — Pages deployment and scheduled report.

## Safety

TradeIQ AI is for education and paper trading only. It is **not** a registered research analyst, investment adviser or broker service. No investment recommendation or implied profit guarantee is made. The beta should be reviewed for applicable SEBI, exchange and data-provider rules before any personalized, paid, security-specific research or broker execution service.

## Founder contact

For feedback: https://github.com/amarghuleaiimsjdh/tradeiq-ai/issues/new — never post personal or financial credentials.

## Short public URL without GitHub username (optional free hosting)

The project includes a [Render static-site Blueprint](render.yaml) for free hosting under a short `*.onrender.com` subdomain; this avoids the GitHub username appearing in the public website address. **The new subdomain is not active until the owner creates the Render service and confirms its assigned URL.** The service is named `tradeiqai`, subject to availability.

[Deploy TradeIQ AI on Render](https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2Famarghuleaiimsjdh%2Ftradeiq-ai)

Choose the static-site **Free** option and verify the Render-assigned address. The Blueprint copies only `index.html`, `assets/`, and `data/` into the published directory; it keeps GitHub as the source of truth and automatically redeploys when the `main` branch changes. Keep the old GitHub Pages URL working until the new site has been verified.
