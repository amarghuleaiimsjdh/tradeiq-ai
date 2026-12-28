# TradeIQ AI — local QA report

Checked: 28 December 2026 (Asia/Kolkata). This report documents **local** verification only; it is **not** a GitHub Pages deployment confirmation.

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

**Not tested in a production browser:** real localStorage persistence across navigation/reloads, third-party TradingView widget availability, public site deployment, GitHub Actions execution/scheduling, or a licensed market data integration. Do not claim these are verified.

## Deployment blocker

Direct GitHub write probe using the connected account on `amarghuleaiimsjdh/tradeiq-ai` returned:

```text
403 Resource not accessible by integration
```

GitHub App installation discovery returned zero installations. The account owner must authorize/install the ChatGPT Codex Connector GitHub App for the target repository before connected writes can be retried, or manually upload the bundled source using GitHub's authenticated interface.

The deployed site is **not verified**. The repository was read but not modified.
