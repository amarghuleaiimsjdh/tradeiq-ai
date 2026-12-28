# Authorized daily OHLC input

Optional files named `RELIANCE.csv`, `TCS.csv`, `HDFCBANK.csv`, `NIFTY50.csv`, etc. use columns:

```
Date,Open,High,Low,Close,Volume
```

Dates must be ascending ISO YYYY-MM-DD, >= 51 completed trading sessions, and use the same pricing basis across the series. Do not commit scraped or redistribution-restricted proprietary data. Before an input is read by the public report generator, record its express redistribution permission in `data/sources.json`:

```json
{
  "RELIANCE": {
    "source": "Your properly licensed historical source and URL",
    "license_or_permission": "Exact license or written permission allowing public redistribution",
    "redistribution_authorized": true
  }
}
```

If a CSV exists without this authorization metadata, it is excluded and displayed as unavailable. **Mark a source authorized only when you actually have the rights.** CSV imports directly in the browser never enter the public repository.
