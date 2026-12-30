#!/usr/bin/env python3
"""PRIVATE Groww NSE 5-minute scanner bridge.

Runs ONLY on 127.0.0.1. Groww token comes from an environment variable.
No orders, no GitHub writes, no third-party resale or redistribution.
API subscription/permission must already be active on the user's Groww account.

Official current historical 5-minute candle endpoint: https://groww.in/trade-api/docs/curl/backtesting
"""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import datetime as dt
import json
import math
import os
import threading
import time
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from zoneinfo import ZoneInfo

IST = ZoneInfo("Asia/Kolkata")
API_URL = "https://api.groww.in/v1/historical/candles"
ROOT = Path(__file__).resolve().parents[1]
UNIVERSE_FILE = ROOT / "data" / "universe.json"
ORIGIN = "https://amarghuleaiimsjdh.github.io"
PUBLIC_DEFAULT_PORT = 8765
MIN_TURNOVER_RUPEES = 50_00_000  # per last completed 5-minute bar, a liquidity screen
MIN_SECONDS_BETWEEN_CALLS = 0.24  # <=250 calls/minute, below Groww published 300/min rate
SCAN_SECONDS = 300

def clock_ist(now=None):
    return (now or dt.datetime.now(dt.timezone.utc)).astimezone(IST)

def parse_timestamp(value):
    if isinstance(value, (float, int)):
        try:
            return dt.datetime.fromtimestamp(value if value < 1e12 else value / 1000, tz=dt.timezone.utc).astimezone(IST)
        except (ValueError, OverflowError, OSError):
            raise ValueError("Invalid exchange timestamp")
    if not isinstance(value, str):
        raise ValueError("Invalid exchange timestamp")
    try:
        parsed = dt.datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
        return (parsed.replace(tzinfo=IST) if parsed.tzinfo is None else parsed.astimezone(IST))
    except ValueError:
        raise ValueError("Invalid exchange timestamp") from None

def parse_candles(payload, now=None):
    now = clock_ist(now)
    if isinstance(payload, dict) and payload.get("status") == "SUCCESS":
        payload = payload.get("payload")
    if not isinstance(payload, dict) or not isinstance(payload.get("candles"), list):
        raise ValueError("Missing API candles")
    if len(payload["candles"]) > 1500:
        raise ValueError("Candles beyond guarded limit")
    result = []
    seen = set()
    for entry in payload["candles"]:
        if not isinstance(entry, list) or len(entry) < 6:
            raise ValueError("Malformed Groww OHLCV")
        stamp = parse_timestamp(entry[0])
        try:
            o, h, l, c, volume = map(float, entry[1:6])
        except (TypeError, ValueError):
            raise ValueError("Non-numeric Groww OHLCV") from None
        if not all(math.isfinite(n) for n in (o, h, l, c, volume)):
            raise ValueError("Non-finite Groww candle")
        if min(o, h, l, c) <= 0 or volume < 0 or h < max(o, l, c) or l > min(o, h, c):
            raise ValueError("OHLCV bounds failed")
        minute = stamp.hour * 60 + stamp.minute
        if minute < 555 or minute > 925 or minute % 5 or stamp.second != 0:
            continue
        # Do not use a five-minute candle until its END has passed.
        if stamp + dt.timedelta(minutes=5) > now:
            continue
        key = (stamp.date(), minute)
        if key in seen:
            raise ValueError("Duplicate Groww candle")
        seen.add(key)
        result.append({"day": stamp.date().isoformat(), "minute": minute,
                       "open": o, "high": h, "low": l, "close": c, "volume": volume})
    return sorted(result, key=lambda x: (x["day"], x["minute"]))

def previous_close(bars, today):
    older = [b for b in bars if b["day"] < today]
    if not older:
        return None
    last_day = older[-1]["day"]
    prev = [b for b in older if b["day"] == last_day]
    if not prev or prev[-1]["minute"] < 920:
        return None
    return prev[-1]["close"]

def technical_candidate(symbol, bars, now=None):
    now = clock_ist(now)
    today = now.date().isoformat()
    minute_now = now.hour * 60 + now.minute
    if now.weekday() > 4 or not (575 <= minute_now < 930):
        return None
    prev = previous_close(bars, today)
    if prev is None:
        return None
    current = [x for x in bars if x["day"] == today]
    opening = [x for x in current if x["minute"] in (555, 560, 565)]
    if len(opening) != 3 or {x["minute"] for x in opening} != {555, 560, 565}:
        return None
    later = [x for x in current if 570 <= x["minute"] <= 925]
    if not later:
        return None
    last = later[-1]
    if minute_now - (last["minute"] + 5) > 10:
        return None
    total_vol = sum(x["volume"] for x in opening + later)
    if total_vol <= 0:
        return None
    opening_high = max(x["high"] for x in opening)
    opening_low = min(x["low"] for x in opening)
    vwap = sum(((x["high"] + x["low"] + x["close"]) / 3) * x["volume"] for x in opening + later) / total_vol
    base_vol = sum(x["volume"] for x in opening) / 3
    recent_vol = sum(x["volume"] for x in later[-3:]) / min(3, len(later))
    ratio = recent_vol / base_vol if base_vol > 0 else 0
    price = last["close"]
    turnover = price * last["volume"]
    side = "BUY" if price > max(opening_high, vwap, prev) else "SHORT" if price < min(opening_low, vwap, prev) else None
    if not side or ratio < 1.2 or turnover < MIN_TURNOVER_RUPEES:
        return None
    stop = min(opening_high, vwap) if side == "BUY" else max(opening_low, vwap)
    risk = abs(price - stop)
    risk_pct = 100 * risk / price
    target = price + risk * 3 if side == "BUY" else price - risk * 3
    if not 0.05 <= risk_pct <= 1.5 or target <= 0:
        return None
    score = min(100, round(30 + min(20, (ratio-1)*12) +
                           min(15, abs(price/prev-1)*450) +
                           min(15, abs(price/(opening_high if side=="BUY" else opening_low)-1)*1000) +
                           min(10, turnover/5e7*10)))
    return {"symbol": symbol, "side": side, "entry": round(price, 2),
            "stop": round(stop, 2), "target": round(target, 2),
            "ratio": 3, "score": score, "observed_at": last["day"] + " " +
            f'{last["minute"]//60:02d}:{last["minute"]%60:02d}' + " IST",
            "volume_pace": round(ratio, 2),
            "previous_close": round(prev, 2),
            "previous_close_change_pct": round(100*(price/prev-1), 2),
            "opening_range_high": round(opening_high, 2),
            "opening_range_low": round(opening_low, 2),
            "vwap": round(vwap, 2),
            "last_completed_candle": last["day"] + " " + f'{last["minute"]//60:02d}:{last["minute"]%60:02d}' + " IST",
            "risk_pct": round(risk_pct, 3),
            "status": "TECHNICAL_WATCH_NEWS_UNVERIFIED",
            "note": "Price/volume breakout passed; NOT an independently news-verified buy/sell instruction."}

def universe_symbols():
    data = json.loads(UNIVERSE_FILE.read_text(encoding="utf8"))
    groups = data.get("groups", {})
    source = groups.get("NIFTY500") or groups.get("NIFTY50") or []
    symbols = list(dict.fromkeys(x for x in source if isinstance(x, str) and
                                  x and len(x) <= 30 and all(c.isalnum() or c in "&._-" for c in x)))
    return symbols[:550]

class GrowwClient:
    def __init__(self, token, opener=None):
        if not token:
            raise ValueError("Activate a paid Groww market-data plan and set GROWW_ACCESS_TOKEN in your private environment.")
        self.token = token
        self.opener = opener or urllib.request.urlopen
        self.last_request = 0.0
        self.rate_lock = threading.Lock()
    def fetch(self, symbol, now=None):
        now = clock_ist(now)
        start = (now - dt.timedelta(days=9)).strftime("%Y-%m-%d 09:15:00")
        end = now.strftime("%Y-%m-%d %H:%M:%S")
        query = urllib.parse.urlencode({
            "exchange": "NSE", "segment": "CASH",
            "groww_symbol": "NSE-" + symbol,
            "start_time": start, "end_time": end, "candle_interval": "5minute"
        })
        with self.rate_lock:
            elapsed = time.monotonic() - self.last_request
            if elapsed < MIN_SECONDS_BETWEEN_CALLS:
                time.sleep(MIN_SECONDS_BETWEEN_CALLS-elapsed)
            self.last_request = time.monotonic()
        request = urllib.request.Request(API_URL + "?" + query, headers={
            "Accept":"application/json", "Authorization":"Bearer "+self.token,
            "X-API-VERSION":"1.0", "User-Agent":"TradeIQ-LocalPersonalResearch/1.0"})
        with self.opener(request, timeout=12) as response:
            raw = response.read(500000)
        data = json.loads(raw)
        if data.get("status") != "SUCCESS":
            raise ValueError("Groww API candle request did not succeed")
        return parse_candles(data, now)

def scan_once(client, symbols, now=None, limit=5):
    explicit_clock = now is not None
    now = clock_ist(now)
    result = []
    failures = 0
    def scan_one(symbol):
        bars = client.fetch(symbol, now)
        return technical_candidate(symbol, bars, now)
    with ThreadPoolExecutor(max_workers=4) as pool:
        jobs = [pool.submit(scan_one, symbol) for symbol in symbols]
        for task in as_completed(jobs):
            try:
                signal = task.result()
                if signal:
                    result.append(signal)
            except (ValueError, OSError, TimeoutError, KeyError, TypeError, AttributeError):
                failures += 1
    checked = now if explicit_clock else clock_ist()
    fresh = []
    for item in result:
        try:
            stamp = dt.datetime.strptime(item["observed_at"], "%Y-%m-%d %H:%M IST").replace(tzinfo=IST)
        except (ValueError, KeyError):
            continue
        age = (checked - (stamp + dt.timedelta(minutes=5))).total_seconds()
        if checked.weekday() < 5 and checked.date() == stamp.date() and 0 <= age <= 600 and            575 <= checked.hour*60+checked.minute < 930:
            fresh.append(item)
    result = fresh
    result.sort(key=lambda s: (-s["score"], s["risk_pct"], s["symbol"]))
    return {"status": "local_private" if result else "no_qualified_setup",
            "source": "Groww personal account · private localhost only",
            "generated_at": dt.datetime.now(dt.timezone.utc).isoformat().replace("+00:00", "Z"),
            "as_of_ist": now.isoformat(), "scanned": len(symbols),
            "errors_skipped": failures, "signals": result[:limit],
            "market_data_rights_confirmed": False, "private_session": True,
            "disclaimer": "Independent NEWS NOT VERIFIED. Research-only technical scenarios; no orders, guarantee, or claimed accuracy."}

def public_status(now):
    return {"status":"awaiting_completed_candles","generated_at":dt.datetime.now(dt.timezone.utc).isoformat().replace("+00:00","Z"),
            "private_session":True,"signals":[],"scanned":0,
            "disclaimer":"Candles must be complete after 09:35 IST; private paid Groww market feed required."}

def serve(port, max_symbols, do_once=False):
    token = os.environ.get("GROWW_ACCESS_TOKEN","")
    if not token:
        raise ValueError("Groww connection not active. Set GROWW_ACCESS_TOKEN securely in your own environment; never put it in ChatGPT or a GitHub repository.")
    client = GrowwClient(token)
    symbols = universe_symbols()[:max_symbols]
    if not symbols:
        raise ValueError("NIFTY universe not yet configured.")
    lock=threading.Lock()
    latest={"status":"initializing","private_session":True,"signals":[],"scanned":0}
    def run_forever():
        nonlocal latest
        while True:
            started = time.monotonic()
            now=clock_ist()
            if now.weekday()<5 and 575 <= now.hour*60+now.minute < 930:
                fresh=scan_once(client,symbols)
            else:
                fresh=public_status(now)
            with lock:
                latest=fresh
            if do_once: break
            time.sleep(max(0, SCAN_SECONDS - (time.monotonic() - started)))
    if do_once:
        run_forever()
        with lock:
            print(json.dumps(latest,ensure_ascii=False,indent=2))
        return
    thread=threading.Thread(target=run_forever,daemon=True)
    thread.start()
    class Handler(BaseHTTPRequestHandler):
        def do_OPTIONS(self):
            self.send_response(204);self.send_cors();self.end_headers()
        def send_cors(self):
            self.send_header("Access-Control-Allow-Origin", ORIGIN)
            self.send_header("Access-Control-Allow-Methods","GET, OPTIONS")
            self.send_header("Access-Control-Allow-Private-Network","true")
            self.send_header("Access-Control-Allow-Headers","Content-Type")
            self.send_header("Cache-Control","no-store")
        def do_GET(self):
            if self.path not in ("/feed","/health"):
                self.send_response(404);self.end_headers();return
            with lock: payload=dict(latest)
            if self.path=="/health":
                payload={"status":payload.get("status","initializing"),"private_session":True}
            content=json.dumps(payload,ensure_ascii=False).encode()
            self.send_response(200);self.send_cors()
            self.send_header("Content-Type","application/json; charset=utf-8")
            self.send_header("Content-Length",str(len(content)))
            self.end_headers();self.wfile.write(content)
        def log_message(self,format,*args):
            pass
    print(f"Groww private scanner listening only on http://127.0.0.1:{port}/feed (not shared to public GitHub)")
    ThreadingHTTPServer(("127.0.0.1",port),Handler).serve_forever()

if __name__=="__main__":
    parser=argparse.ArgumentParser(description="Private Groww 5min NIFTY500 research bridge, NO ORDERS")
    parser.add_argument("--port",type=int,default=PUBLIC_DEFAULT_PORT)
    parser.add_argument("--max-symbols",type=int,default=508)
    parser.add_argument("--once",action="store_true")
    args=parser.parse_args()
    if not 1 <= args.port <= 65535 or not 10 <= args.max_symbols <= 600:
        raise SystemExit("Select a valid port and 10–600 symbols")
    try:serve(args.port,args.max_symbols,args.once)
    except ValueError as e:raise SystemExit(str(e)) from None
