#!/usr/bin/env python3
"""Public headline links for the personal educational watchlist.

RSS headlines are attributed and linked, not analyzed as bullish/bearish signals.
No NSE price quotes are collected, copied or inferred here.
"""
import json
import re
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "news.json"
TERMS = {
    "RELIANCE": "Reliance Industries share price stock",
    "TCS": "TCS Tata Consultancy Services shares stock",
    "HDFCBANK": "HDFC Bank shares results",
    "ICICIBANK": "ICICI Bank stock shares",
    "INFY": "Infosys shares stock",
    "SBIN": "State Bank of India SBI shares",
    "BHARTIARTL": "Bharti Airtel share stock",
    "ITC": "ITC Limited shares stock",
    "LT": "Larsen Toubro L&T shares stock",
    "AXISBANK": "Axis Bank shares stock",
    "WIPRO": "Wipro shares stock",
    "MARUTI": "Maruti Suzuki shares stock",
}

NAME_MATCH = {
    "RELIANCE": r"\breliance\b",
    "TCS": r"\btcs\b|tata consultancy",
    "HDFCBANK": r"hdfc bank|hdfcbank",
    "ICICIBANK": r"icici bank|icicibank",
    "INFY": r"\binfosys\b|\binfy\b",
    "SBIN": r"state bank of india|\bsbi\b|\bsbin\b",
    "BHARTIARTL": r"airtel|\bbharti\b",
    "ITC": r"\bitc\b",
    "LT": r"larsen|l&t",
    "AXISBANK": r"axis bank|axisbank",
    "WIPRO": r"\bwipro\b",
    "MARUTI": r"\bmaruti\b",
}

def parse_feed(xml_bytes, now, symbol=None):
    root = ET.fromstring(xml_bytes)
    result = []
    for item in root.findall(".//channel/item")[:15]:
        headline = " ".join((item.findtext("title") or "").split())[:160]
        url = (item.findtext("link") or "").strip()
        source = " ".join((item.findtext("source") or "Unknown publisher").split())[:70]
        pubdate = (item.findtext("pubDate") or "").strip()
        if not (headline and url.startswith("https://news.google.com/")):
            continue
        if symbol and not re.search(NAME_MATCH[symbol], headline, re.IGNORECASE):
            continue
        if re.search(r"(Live NSE:|Stock Price & Chart|Historical Share Price|Share Price History)", headline, re.IGNORECASE):
            continue
        try:
            moment = parsedate_to_datetime(pubdate).astimezone(timezone.utc)
        except (ValueError, TypeError, IndexError):
            continue
        if now - timedelta(hours=36) <= moment <= now + timedelta(minutes=10):
            result.append({"headline": headline, "publisher": source,
                           "url": url, "published_at": moment.isoformat().replace("+00:00", "Z")})
        if len(result) == 3:
            break
    return result

def generate(now=None, opener=None):
    now = now or datetime.now(timezone.utc)
    opener = opener or urllib.request.urlopen
    entries, failures = {}, []
    for symbol, terms in TERMS.items():
        query = urllib.parse.urlencode({"q": terms + " when:1d", "hl": "en-IN", "gl": "IN", "ceid": "IN:en"})
        url = "https://news.google.com/rss/search?" + query
        request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (TradeIQ personal research)"})
        try:
            with opener(request, timeout=8) as response:
                content = response.read(220_000)
            entries[symbol] = parse_feed(content, now, symbol)
        except (OSError, ValueError, ET.ParseError, TimeoutError) as error:
            entries[symbol] = []
            failures.append(symbol + ": " + type(error).__name__)
    success_count = sum(1 for k in TERMS if k not in {f.split(":")[0] for f in failures})
    return {
        "schema_version": 1, "generated_at": now.isoformat(timespec="seconds").replace("+00:00", "Z"),
        "data_type": "public_news_headline_links_only", "source": "Google News RSS / linked publishers",
        "status": "ok" if success_count == len(TERMS) else ("partial" if success_count else "unavailable"),
        "note": "Headline mentions do not prove direction, accuracy, causality, price movement or a trading edge. Verify the full publisher story.",
        "items_by_symbol": entries, "fetch_warnings": failures,
    }

def main():
    payload = generate()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print("News feeds: " + payload["status"] + "; sources available: " +
          str(len(TERMS) - len(payload["fetch_warnings"])))
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
