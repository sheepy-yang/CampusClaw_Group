import importlib.util
import pathlib
import unittest


spec = importlib.util.spec_from_file_location("load_smoke", pathlib.Path(__file__).with_name("load-smoke.py"))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class LoadGateTests(unittest.TestCase):
    def test_complete_metrics_and_pass(self):
        result = module.summarize([(200, 10), (200, 20), (200, 30), (200, 40)], 0.2, 2, 50, 0, 10)
        self.assertTrue(result["ok"])
        self.assertEqual(result["successes"], 4)
        self.assertEqual(result["latencyMs"]["p50"], 20)
        self.assertEqual(result["latencyMs"]["p95"], 40)
        self.assertEqual(result["latencyMs"]["p99"], 40)
        self.assertEqual(result["requestsPerSecond"], 20)

    def test_each_threshold_can_fail(self):
        cases = [(5, 0, 1, "latency"), (50, 0, 1, "failureRate"), (50, 1, 100, "throughput")]
        for p95, error_rate, min_rps, gate in cases:
            with self.subTest(gate=gate):
                result = module.summarize([(200, 10), (500, 20)], 1, 2, p95, error_rate, min_rps)
                self.assertFalse(result["ok"])
                self.assertFalse(result["gates"][gate])


if __name__ == "__main__":
    unittest.main()
