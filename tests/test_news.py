import sys
import unittest
from datetime import datetime, timezone
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from fetch_news import parse_feed

class NewsMetadataTests(unittest.TestCase):
    def test_attributed_recent_google_links_only(self):
        now = datetime(2026, 12, 29, 5, 0, tzinfo=timezone.utc)
        xml = b'''<rss><channel>
          <item><title>Company update - News Source</title><link>https://news.google.com/rss/articles/ABC</link><source>News Source</source><pubDate>Tue, 29 Dec 2026 04:30:00 GMT</pubDate></item>
          <item><title>Unsafe URL</title><link>javascript:alert(1)</link><pubDate>Tue, 29 Dec 2026 04:30:00 GMT</pubDate></item>
          <item><title>Old article</title><link>https://news.google.com/rss/articles/OLD</link><pubDate>Tue, 22 Dec 2026 04:30:00 GMT</pubDate></item>
        </channel></rss>'''
        results = parse_feed(xml, now)
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["publisher"], "News Source")

if __name__ == "__main__":
    unittest.main()
