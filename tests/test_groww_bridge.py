import datetime as dt
import io
import json
import urllib.parse
import sys, unittest
from pathlib import Path
from zoneinfo import ZoneInfo

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from groww_private_bridge import parse_candles, technical_candidate, previous_close, scan_once, public_status, IST, GrowwClient, API_URL

NOW=dt.datetime(2026,12,29,9,40,tzinfo=IST)

def candles(up=True):
    result=[]
    for minute in (555,560,565,570,575):
        if minute<570:
            o,h,l,c,v=99.6,100.0,99.3,99.7,2000
        elif up:
            o,h,l,c,v=100.1,101.0,100.0,100.9,100000
        else:
            o,h,l,c,v=98.8,99.0,97.8,98.0,100000
        result.append([f"2026-12-29T{minute//60:02d}:{minute%60:02d}:00",o,h,l,c,v,None])
    prev=[[f"2026-12-28T{m//60:02d}:{m%60:02d}:00",99.0,100.0,98.5,99.0,10000,None]for m in(555,920,925)]
    return {"status":"SUCCESS","payload":{"candles":prev+result}}

class PrivateGrowwTests(unittest.TestCase):
    def test_live_client_uses_current_documented_5min_candle_endpoint(self):
        captured=[]
        def fake_open(request,timeout=12):
            captured.append(request.full_url)
            return io.BytesIO(json.dumps(candles()).encode())
        client=GrowwClient('dummy-secret-never-exposed', opener=fake_open)
        bars=client.fetch('RELIANCE',NOW)
        self.assertEqual(len(bars),8)
        self.assertEqual(API_URL,'https://api.groww.in/v1/historical/candles')
        url=urllib.parse.urlparse(captured[0])
        params=urllib.parse.parse_qs(url.query)
        self.assertEqual(params['groww_symbol'],['NSE-RELIANCE'])
        self.assertEqual(params['candle_interval'],['5minute'])
        self.assertEqual(params['exchange'],['NSE'])
        self.assertNotIn('dummy-secret',captured[0])
    def test_candles_persist_no_private_keys(self):
        bars=parse_candles(candles(),NOW)
        self.assertEqual(len(bars),8)
        self.assertEqual(previous_close(bars,"2026-12-29"),99.0)
        self.assertEqual(bars[-1]["minute"],575)
    def test_first_candle_not_completed_at_open(self):
        now=dt.datetime(2026,12,29,9,30,tzinfo=IST)
        b=parse_candles(candles(),now)
        self.assertFalse(any(x["day"]=="2026-12-29" and x["minute"]>=570 for x in b))
        self.assertIsNone(technical_candidate("RELIANCE",b,now))
    def test_buy_technical_signal(self):
        bars=parse_candles(candles(),NOW)
        signal=technical_candidate("RELIANCE",bars,NOW)
        self.assertIsNotNone(signal)
        self.assertEqual(signal["side"],"BUY")
        self.assertAlmostEqual((signal["target"]-signal["entry"])/(signal["entry"]-signal["stop"]),3,places=2)
        self.assertEqual(signal["status"],"TECHNICAL_WATCH_NEWS_UNVERIFIED")
    def test_invalid_ohlc_rejected(self):
        bad=candles()
        bad["payload"]["candles"][-1][2]=90.0
        with self.assertRaisesRegex(ValueError,"OHLCV"):
            parse_candles(bad,NOW)
    def test_duplicates_rejected(self):
        bad=candles()
        bad["payload"]["candles"].append(bad["payload"]["candles"][-1])
        with self.assertRaisesRegex(ValueError,"Duplicate"):
            parse_candles(bad,NOW)
    def test_short_signal(self):
        bars=parse_candles(candles(False),NOW)
        signal=technical_candidate("SBIN",bars,NOW)
        self.assertIsNotNone(signal)
        self.assertEqual(signal["side"],"SHORT")
        self.assertTrue(signal["target"]<signal["entry"]<signal["stop"])
    def test_five_slots_not_forced(self):
        class Fake:
            def fetch(self,symbol,now):return parse_candles(candles(),now) if symbol=="RELIANCE" else []
        r=scan_once(Fake(),["RELIANCE","TCS","SBIN"],NOW)
        self.assertEqual(len(r["signals"]),1)
        self.assertFalse(r["market_data_rights_confirmed"])
        self.assertTrue(r["private_session"])
    def test_full_day_noon_nse_candle(self):
        today = dt.datetime(2026, 12, 29, 12, 5, tzinfo=IST)
        bar_data = candles()
        bar_data["payload"]["candles"].append(
            ["2026-12-29T12:00:00", 100.8, 101.6, 100.7, 101.4, 100000, None]
        )
        rows = parse_candles(bar_data, today)
        signal = technical_candidate("RELIANCE", rows, today)
        self.assertIsNotNone(signal)
        self.assertEqual(signal["side"], "BUY")
    def test_nse_after_close_no_new_signal(self):
        now = dt.datetime(2026, 12, 29, 15, 31, tzinfo=IST)
        b = parse_candles(candles(), now)
        self.assertIsNone(technical_candidate("RELIANCE", b, now))
    def test_session_closed(self):
        r=public_status(dt.datetime(2026,12,29,9,28,tzinfo=IST))
        self.assertEqual(r["signals"],[])
    def test_timestamp_utc_treated_correctly(self):
        x=candles()
        x["payload"]["candles"][-1][0]="2026-12-29T04:05:00Z"
        b=parse_candles(x,NOW)
        self.assertEqual(b[-1]["minute"],575)

if __name__=="__main__":unittest.main()
