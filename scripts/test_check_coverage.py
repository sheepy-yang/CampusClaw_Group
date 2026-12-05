import unittest

from check_coverage import missed_floors


class CoverageGateTests(unittest.TestCase):
    def test_accepts_exact_floor(self):
        self.assertEqual(missed_floors({"total": 50.0}, {"total": 50.0}), [])

    def test_rejects_below_floor_and_missing_metric(self):
        self.assertEqual(len(missed_floors({"total": 49.9}, {"total": 50.0, "critical": 70.0})), 2)


if __name__ == "__main__":
    unittest.main()
