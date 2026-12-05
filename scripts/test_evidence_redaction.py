import importlib.util
import json
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("yang_frontend_io_smoke.py")
spec = importlib.util.spec_from_file_location("frontend_smoke", SCRIPT)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class EvidenceRedactionTest(unittest.TestCase):
    def test_callable_expectation_is_serializable(self):
        value = module.evidence_expectation(lambda status, response: status == 200)
        self.assertEqual(value, "custom predicate")
        self.assertEqual(json.dumps({"expect": value, "pass": True}), '{"expect": "custom predicate", "pass": true}')

    def test_nested_sensitive_fields_are_removed(self):
        value = "fixture-" + "session-value"
        record = {
            "request": {"password": value, "headers": {"Authorization": value}},
            "response": {"token": value, "items": [{"api_key": value}, {"status": "ok"}]},
        }
        result = module.sanitize(record)
        serialized = json.dumps(result)
        self.assertNotIn(value, serialized)
        self.assertEqual(result["request"]["password"], "[REDACTED]")
        self.assertEqual(result["response"]["items"][1]["status"], "ok")

    def test_existing_login_records_are_redacted(self):
        path = SCRIPT.parents[1] / "docs/yang-evaluation/frontend-io-results.jsonl"
        rows = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
        login = [row for row in rows if row.get("case", "").startswith("login-")]
        self.assertEqual(len(login), 3)
        for row in login:
            self.assertTrue(row["response"]["token"] == "[REDACTED]", "login token was not redacted")
            self.assertTrue(row["request"]["password"] == "[REDACTED]", "login password was not redacted")


if __name__ == "__main__":
    unittest.main()
