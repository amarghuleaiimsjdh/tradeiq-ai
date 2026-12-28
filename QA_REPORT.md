# TradeIQ AI — local QA report

Checked: 28 December 2026 (Asia/Kolkata). Local QA is described below, followed by independently checked GitHub Actions deployment outcomes.

## Automated unit tests — 10 passed

From the repository root:

```sh
node --test tests/test_calc.cjs
python -m unittest discover -s tests -p 'test_*.py' -v
python scripts/generate_report.py
python -m json.tool data/report.json
```

- JavaScript: six tests passed (risk/reward, position-sizing validation, paper buy/partial sell, insufficient funds/holdings, RSI/ATR, bad OHLC input).
- Python: four tests passed (freshness/uncertainty, market-data redistribution authorization, RSI/ATR, unavailable dataset).
- Report generator completed with `status=unavailable`, `stocks=[]`, and no invented values, as required when permitted sources are absent.

## Isolated browser interaction tests — passed

Rendered the HTML/CSS/JS inside Chromium using `set_content`, with a **mock localStorage** because this execution environment blocks navigating to `localhost`, file URLs, and arbitrary hosts. At 1440×900 and 390×844:

- No horizontal document overflow, no uncaught JavaScript page exceptions.
- Calculator example: ₹100 entry, ₹97 stop and ₹106 target displayed a 2:1 reward/risk ratio.
- Paper buy 10 @ ₹100: virtual cash became ₹99,000.
- Paper sell 4 @ ₹110: virtual cash became ₹99,440 with ₹40 realized P&L.
- CSV journal export created the expected filename with two trades in the journal table.
- 60-row valid daily OHLC CSV populated chart calculations, including SMA 20/50 and RSI.

**Not tested directly in a public browser:** localStorage persistence across reloads on GitHub Pages, TradingView availability, and third-party licensed market data. Live scheduled timing is also unverified because the schedule has not yet elapsed.

## GitHub deployment verification (28 December 2026)

- The GitHub App authorization has been restored. The complete website and report scripts are committed to main.
- GitHub Pages initial publish run [52345176930](https://github.com/amarghuleaiimsjdh/tradeiq-ai/actions/runs/52345176930) succeeded.
- Pages publish run [52345400767](https://github.com/amarghuleaiimsjdh/tradeiq-ai/actions/runs/52345400767) succeeded.
- Morning report run [52345400810](https://github.com/amarghuleaiimsjdh/tradeiq-ai/actions/runs/52345400810) succeeded, including both report-generation and Pages deployment jobs.
- The main branch contains the generated `data/report.json` with status `unavailable` (no approved feed). No market prices were invented.
- GitHub's deploy logs returned the environment URL https://amarghuleaiimsjdh.github.io/tradeiq-ai/.

**Verification limit:** GitHub's build and deployment steps succeeded, but this test environment blocks direct external HTTP and real-browser visits to the public URL. Therefore, actual public page rendering and external TradingView embeds were not independently verified.