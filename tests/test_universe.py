import sys, unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from fetch_universe import parse_index_csv, update, GROUPS

class UniverseTests(unittest.TestCase):
    def test_parser_accepts_official_columns(self):
        a=parse_index_csv(("Company Name,Industry,Symbol,Series,ISIN Code\n" +
          "".join(f"Company {i},IT,XSTOCK{i},EQ,INF000000000\n" for i in range(50))).encode())
        self.assertEqual(len(a),50)
    def test_no_fabricated_membership_on_failed_fetch(self):
        original={"groups":{"STARTER":["RELIANCE","INFY"]},"symbols":[{"symbol":"RELIANCE","name":"Reliance Industries"}]}
        def bad(_):raise ValueError("network blocked")
        x=update(original,loader=bad)
        self.assertEqual(x["status"],"starter_unverified")
        self.assertFalse(x["verified_index_membership"])
        self.assertEqual(x["groups"]["NIFTY50"] if "NIFTY50" in x["groups"] else [],[])
        self.assertEqual(len(x["symbols"]),2)
    def test_successful_membership_can_be_filtered(self):
        def ok(file):
            return {"BANK1":"BANK 1", "BANK2":"BANK 2", "RELIANCE":"Reliance Industries"}
        original={"groups":{"STARTER":["INFY"]},"symbols":[]}
        x=update(original,loader=ok)
        self.assertTrue(x["verified_index_membership"])
        self.assertEqual(len(x["verified_groups_this_run"]),len(GROUPS))
        self.assertIn("BANK1",x["groups"]["BANKNIFTY"])
        self.assertIn("STARTER",next(z for z in x["symbols"] if z["symbol"]=="INFY")["indices"])
if __name__=="__main__": unittest.main()
