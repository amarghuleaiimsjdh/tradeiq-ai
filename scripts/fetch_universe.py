#!/usr/bin/env python3
"""Refresh stock-universe *membership only* from official published NSE Indices CSV files.

No prices, volume, recommendations or licensed market feeds are collected.
If a public index endpoint is unavailable, preserve last verified groups and
mark their verification timestamp rather than invent constituents.
"""
import csv
import io
import json
import re
import sys
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "data" / "universe.json"
GROUPS = {
    "NIFTY50": "ind_nifty50list.csv",
    "BANKNIFTY": "ind_niftybanklist.csv",
    "NEXT50": "ind_niftynext50list.csv",
    "MIDCAP50": "ind_niftymidcap50list.csv",
    "NIFTY500": "ind_nifty500list.csv",
}
BASES = (
    "https://www.niftyindices.com/IndexConstituent/",
    "https://nsearchives.nseindia.com/content/indices/",
)
SYMBOL_PATTERN = re.compile(r"^[A-Z0-9&._-]{2,30}$")

def parse_index_csv(content):
    if len(content) > 1_000_000:
        raise ValueError("Constituent file is unexpectedly large")
    data = content.decode("utf-8-sig")
    reader = csv.DictReader(io.StringIO(data))
    if not reader.fieldnames:
        raise ValueError("Missing CSV headers")
    lookup = {v.lower().strip(): v for v in reader.fieldnames}
    sym = lookup.get("symbol")
    company = lookup.get("company name")
    if not sym or not company:
        raise ValueError("Expected Symbol and Company Name columns")
    out = {}
    for row in reader:
        symbol = str(row.get(sym) or "").strip().upper()
        name = str(row.get(company) or "").strip()
        if not SYMBOL_PATTERN.fullmatch(symbol) or not 2 <= len(name) <= 150:
            continue
        if symbol in out:
            raise ValueError("Duplicate constituent " + symbol)
        out[symbol] = name
    if not 10 <= len(out) <= 600:
        raise ValueError("Unexpected number of index constituents: " + str(len(out)))
    return out

def fetch_csv(filename, opener=None):
    opener = opener or urllib.request.urlopen
    last_error = None
    for base in BASES:
        try:
            req = urllib.request.Request(base + filename, headers={
                "User-Agent": "Mozilla/5.0 TradeIQ-Universe-Research/1.0",
                "Accept": "text/csv,text/plain,*/*",
                "Referer": "https://www.niftyindices.com/",
            })
            with opener(req, timeout=12) as response:
                data = response.read(1_000_001)
            return parse_index_csv(data)
        except (OSError, ValueError, UnicodeError, TimeoutError) as exc:
            last_error = exc
    raise ValueError("Official CSV could not be validated: " + type(last_error).__name__)

def update(existing=None, loader=None, now=None):
    now = now or datetime.now(timezone.utc)
    stamp = now.isoformat(timespec="seconds").replace("+00:00", "Z")
    old = existing if isinstance(existing, dict) else {}
    old_groups = old.get("groups", {}) if isinstance(old.get("groups", {}), dict) else {}
    old_symbols = old.get("symbols", []) if isinstance(old.get("symbols", []), list) else []
    old_names = {x["symbol"]: x.get("name", x["symbol"]) for x in old_symbols
                 if isinstance(x, dict) and isinstance(x.get("symbol"), str)}
    verified = {}
    groups = {"STARTER": old_groups.get("STARTER", [])}
    errors = []
    retained_verified = False
    for group, filename in GROUPS.items():
        try:
            members = (loader or fetch_csv)(filename)
            verified[group] = members
            groups[group] = sorted(members)
            old_names.update(members)
        except (ValueError, OSError, TimeoutError) as exc:
            errors.append(group + " unavailable: " + type(exc).__name__)
            # Carry forward previously published official memberships, but flag stale.
            if old.get("verified_index_membership") is True and group in old_groups:
                groups[group] = old_groups[group]
                retained_verified = True
    starter = [s for s in groups["STARTER"] if isinstance(s, str) and SYMBOL_PATTERN.fullmatch(s)]
    groups["STARTER"] = sorted(set(starter))
    valid_groups = {g: list(dict.fromkeys(x for x in members if SYMBOL_PATTERN.fullmatch(x)))
                    for g, members in groups.items()}
    symbols = sorted(set().union(*(set(v) for v in valid_groups.values())))
    inverse = {s: [] for s in symbols}
    for group, members in valid_groups.items():
        for symbol in members:
            inverse[symbol].append(group)
    return {
        "schema_version": 2,
        "generated_at": stamp,
        "status": "ok" if len(verified) == len(GROUPS) else ("partial" if verified else ("stale" if retained_verified else "starter_unverified")),
        "source": "Official NSE Indices constituent CSV; STARTER group is separately curated and not verified for index membership",
        "verified_index_membership": bool(verified) or retained_verified,
        "verified_groups_this_run": sorted(verified),
        "groups": valid_groups,
        "symbols": [{"symbol": s, "name": old_names.get(s, s), "indices": inverse[s]} for s in symbols],
        "errors": errors,
    }

def main():
    try:
        original = json.loads(OUTPUT.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        original = {"groups": {"STARTER": []}, "symbols": []}
    new = update(original)
    OUTPUT.parent.mkdir(exist_ok=True, parents=True)
    OUTPUT.write_text(json.dumps(new, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Universe update {new['status']}: {len(new['symbols'])} symbols, verified groups: {','.join(new['verified_groups_this_run'])}")
    for message in new["errors"]:
        print("::warning::" + message)
    return 0

if __name__ == "__main__":
    sys.exit(main())
