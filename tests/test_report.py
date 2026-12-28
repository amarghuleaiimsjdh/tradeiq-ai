import json
import tempfile
import unittest
from datetime import date, datetime, timezone, timedelta
from pathlib import Path
from scripts.generate_report import analyse, make_report, rsi, atr


class ReportTests(unittest.TestCase):
    def sample_bars(self, n=55):
        return [{'day': date(2026, 11, 1) + timedelta(days=i), 'open': float(100 + i), 'high': float(102 + i),
                 'low': float(98 + i), 'close': float(100 + i)} for i in range(n)]

    def test_rsi_and_atr(self):
        closes = [100] * 20
        self.assertEqual(rsi(closes), 50)
        bars = [{'high': 101, 'low': 99, 'close': 100}] * 20
        self.assertEqual(atr(bars), 2)

    def test_analysis_uncertainty_stale(self):
        bars = self.sample_bars()
        r = analyse('TCS', bars, 'Authorized source', date(2026, 12, 29))
        self.assertEqual(r['data_status'], 'HISTORICAL EOD')
        self.assertEqual(r['watchlist_group'], 'monitor_for_learning')
        r = analyse('TCS', bars, 'Authorized source', date(2027, 1, 10))
        self.assertEqual(r['data_status'], 'STALE')
        self.assertEqual(r['watchlist_group'], 'avoid_due_to_uncertainty')

    def test_unavailable_without_data(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / 'data' / 'prices').mkdir(parents=True)
            (root / 'data' / 'sources.json').write_text('{}')
            r = make_report(root, datetime(2026, 12, 28, tzinfo=timezone.utc))
            self.assertEqual(r['status'], 'unavailable')
            self.assertEqual(r['stocks'], [])

    def test_missing_redistribution_permission_rejected(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / 'data' / 'prices').mkdir(parents=True)
            path = root / 'data' / 'prices' / 'TCS.csv'
            rows = ['Date,Open,High,Low,Close']
            from datetime import timedelta
            rows += [f'{(date(2026, 10, 1)+timedelta(days=i)).isoformat()},100,101,99,100' for i in range(55)]
            path.write_text('\n'.join(rows))
            (root / 'data' / 'sources.json').write_text('{}')
            report = make_report(root, datetime(2026, 12, 28, tzinfo=timezone.utc))
            self.assertEqual(report['status'], 'unavailable')
            self.assertIn('permission', report['errors'][0])

if __name__ == '__main__':
    unittest.main()
