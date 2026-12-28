#!/usr/bin/env python3
"""Generate a reproducible, non-advisory research brief from explicitly authorized CSV files.

No scraping, hidden market API, or unlicensed quote redistribution is performed.
The report truthfully marks unavailable, insufficient, and stale market data.
"""
import csv
import json
import math
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
PRICES = ROOT / 'data' / 'prices'
SOURCES = ROOT / 'data' / 'sources.json'
OUTPUT = ROOT / 'data' / 'report.json'
IST = ZoneInfo('Asia/Kolkata')
SYMBOLS = ('RELIANCE', 'TCS', 'HDFCBANK', 'ICICIBANK', 'INFY', 'SBIN',
           'BHARTIARTL', 'ITC', 'LT', 'AXISBANK', 'WIPRO', 'MARUTI',
           'NIFTY50', 'BANKNIFTY')


def average(numbers):
    return sum(numbers) / len(numbers)


def rsi(closes, period=14):
    if len(closes) < period + 1:
        return None
    changes = [closes[i] - closes[i - 1] for i in range(1, len(closes))]
    gain = average([max(x, 0) for x in changes[:period]])
    loss = average([max(-x, 0) for x in changes[:period]])
    for change in changes[period:]:
        gain = (gain * (period - 1) + max(change, 0)) / period
        loss = (loss * (period - 1) + max(-change, 0)) / period
    if loss == 0:
        return 100.0 if gain else 50.0
    return 100 - 100 / (1 + gain / loss)


def atr(bars, period=14):
    if len(bars) < period + 1:
        return None
    ranges = [max(row['high'] - row['low'],
                  abs(row['high'] - bars[i - 1]['close']),
                  abs(row['low'] - bars[i - 1]['close']))
              for i, row in enumerate(bars) if i]
    value = average(ranges[:period])
    for tr in ranges[period:]:
        value = (value * (period - 1) + tr) / period
    return value


def read_prices(path):
    if path.stat().st_size > 3_000_000:
        raise ValueError('CSV too large')
    with path.open(newline='', encoding='utf-8-sig') as handle:
        reader = csv.DictReader(handle)
        if not reader.fieldnames:
            raise ValueError('Missing header')
        reader.fieldnames = [x.strip().lower() for x in reader.fieldnames]
        if not set(('date', 'open', 'high', 'low', 'close')).issubset(reader.fieldnames):
            raise ValueError('Expected Date,Open,High,Low,Close columns')
        rows = []
        for row in reader:
            day = date.fromisoformat(row['date'].strip())
            o, h, l, c = (float(row[k]) for k in ('open', 'high', 'low', 'close'))
            if not all(math.isfinite(x) and x > 0 for x in (o, h, l, c)):
                raise ValueError('Non-positive or non-finite OHLC price')
            if h < max(o, l, c) or l > min(o, h, c):
                raise ValueError('Inconsistent OHLC row')
            if rows and day <= rows[-1]['day']:
                raise ValueError('Dates must be increasing and unique')
            if day > datetime.now(IST).date():
                raise ValueError('Future-dated source data')
            rows.append({'day': day, 'open': o, 'high': h, 'low': l, 'close': c})
            if len(rows) > 3000:
                raise ValueError('CSV exceeds 3000 daily rows')
    return rows


def analyse(symbol, bars, source, today):
    closes = [b['close'] for b in bars]
    last = bars[-1]
    m20, m50 = average(closes[-20:]), average(closes[-50:])
    r, volatility = rsi(closes), atr(bars)
    support, resistance = min(b['low'] for b in bars[-20:]), max(b['high'] for b in bars[-20:])
    age = (today - last['day']).days
    is_stale = age > 7
    high_volatility = volatility / last['close'] > 0.05
    aligned_up = last['close'] > m20 > m50
    aligned_down = last['close'] < m20 < m50
    trend = 'Historical upward alignment' if aligned_up else ('Historical downward alignment' if aligned_down else 'Mixed/uncertain moving averages')
    caution = ('Do not rely on stale observations.' if is_stale else
               'High historical ATR relative to price; treat as uncertain.' if high_volatility else
               'Mixed/uncertain historical trend; avoid drawing a strong conclusion.' if not (aligned_up or aligned_down) else
               'Descriptive, lagging observations only. Not an entry or exit recommendation.')
    return {
        'symbol': symbol, 'date': last['day'].isoformat(), 'close': round(last['close'], 4),
        'sma20': round(m20, 4), 'sma50': round(m50, 4),
        'rsi14': round(r, 2), 'atr14': round(volatility, 4),
        'support': round(support, 4), 'resistance': round(resistance, 4),
        'observation': trend, 'data_status': 'STALE' if is_stale else 'HISTORICAL EOD',
        'caution': caution, 'source': source, 'watchlist_group': 'avoid_due_to_uncertainty' if (is_stale or high_volatility or not (aligned_up or aligned_down)) else 'monitor_for_learning',
    }


def make_report(root=ROOT, now=None):
    now = now or datetime.now(timezone.utc)
    today = now.astimezone(IST).date()
    report = {'schema_version': 1, 'generated_at': now.isoformat(timespec='seconds').replace('+00:00', 'Z'),
              'report_timezone': 'Asia/Kolkata', 'status': 'unavailable',
              'source': 'No approved historical data feed configured',
              'message': 'No market prices are published unless approved CSV sources are configured and checked.',
              'stocks': [], 'errors': [], 'market_data_last_session': None,
              'methodology': 'Daily close, 20/50 SMA, Wilder RSI14/ATR14 and 20-session high/low. No intraday predictions.'}
    prices = root / 'data' / 'prices'
    source_path = root / 'data' / 'sources.json'
    try:
        sources = json.loads(source_path.read_text(encoding='utf-8'))
    except (FileNotFoundError, json.JSONDecodeError) as exc:
        sources = {}
        report['errors'].append('Source authorization metadata missing or invalid: ' + type(exc).__name__)
    latest = []
    for symbol in SYMBOLS:
        path = prices / (symbol + '.csv')
        if not path.is_file():
            continue
        meta = sources.get(symbol, {}) if isinstance(sources, dict) else {}
        if not (isinstance(meta, dict) and meta.get('redistribution_authorized') is True
                and isinstance(meta.get('source'), str) and meta.get('source').strip()
                and isinstance(meta.get('license_or_permission'), str) and meta.get('license_or_permission').strip()):
            report['errors'].append(symbol + ': excluded; explicitly documented redistribution permission required.')
            continue
        try:
            bars = read_prices(path)
            if len(bars) < 51:
                raise ValueError('At least 51 daily sessions are required')
            stock = analyse(symbol, bars, meta['source'].strip(), today)
            report['stocks'].append(stock)
            latest.append(stock['date'])
        except (ValueError, OSError, KeyError, TypeError, IndexError, OverflowError) as exc:
            report['errors'].append(f'{symbol}: {str(exc)[:160]}')
    if report['stocks']:
        fresh = sum(x['data_status'] != 'STALE' for x in report['stocks'])
        report['status'] = 'ok' if fresh == len(report['stocks']) and not report['errors'] else 'partial'
        report['source'] = 'User-authorized historical OHLC CSV (see per-symbol attribution)'
        report['market_data_last_session'] = max(latest)
        report['message'] = f'{len(report["stocks"])} permitted symbols analysed; {fresh} have non-stale input. Historical observations only.'
    else:
        report['message'] = 'No approved, valid historical price files available. No stock picks or prices were generated.'
    return report


def main():
    report = make_report()
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(report, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    print(f'Morning brief status: {report["status"]}; symbols: {len(report["stocks"])}; errors: {len(report["errors"])}')
    for error in report['errors']:
        print('::warning::' + error)
    if report['status'] == 'unavailable':
        print('::notice::Market data unavailable. The report intentionally contains no invented prices.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
