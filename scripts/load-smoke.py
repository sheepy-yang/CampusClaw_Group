#!/usr/bin/env python3
"""Bounded, dependency-free load smoke test for an already running stack."""

from __future__ import annotations

import argparse
import concurrent.futures
import json
import os
import statistics
import time
import urllib.error
import urllib.request


def request_json(url: str, method: str = "GET", token: str = "", body: dict | None = None) -> tuple[int, object]:
    payload = json.dumps(body).encode() if body is not None else None
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    request = urllib.request.Request(url, data=payload, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            return response.status, json.loads(response.read() or b"{}")
    except urllib.error.HTTPError as error:
        return error.code, json.loads(error.read() or b"{}")
    except (urllib.error.URLError, TimeoutError, OSError):
        return 0, {}


def percentile(values: list[float], fraction: float) -> float:
    index = max(0, min(len(values) - 1, int(len(values) * fraction + 0.999999) - 1))
    return values[index]


def summarize(results: list[tuple[int, float]], duration: float, concurrency: int,
              p95_budget: float, max_failure_rate: float, min_rps: float) -> dict:
    latencies = sorted(latency for _, latency in results)
    failures = sum(status != 200 for status, _ in results)
    count = len(results)
    failure_rate = failures / count
    rps = count / duration if duration > 0 else 0.0
    p95 = percentile(latencies, 0.95)
    gates = {"latency": p95 <= p95_budget, "failureRate": failure_rate <= max_failure_rate,
             "throughput": rps >= min_rps}
    return {
        "ok": all(gates.values()), "requests": count, "successes": count - failures,
        "failures": failures, "failureRate": round(failure_rate, 4), "concurrency": concurrency,
        "durationSeconds": round(duration, 3), "requestsPerSecond": round(rps, 2),
        "latencyMs": {"mean": round(statistics.fmean(latencies), 2),
                      "p50": round(percentile(latencies, 0.50), 2),
                      "p95": round(p95, 2), "p99": round(percentile(latencies, 0.99), 2),
                      "max": round(max(latencies), 2)},
        "thresholds": {"p95Ms": p95_budget, "maxFailureRate": max_failure_rate, "minRps": min_rps},
        "gates": gates,
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-url", default=os.getenv("LOAD_BASE_URL", "http://127.0.0.1:18088"))
    parser.add_argument("--requests", type=int, default=100)
    parser.add_argument("--concurrency", type=int, default=10)
    parser.add_argument("--p95-ms", type=float, default=1500)
    parser.add_argument("--max-failure-rate", type=float, default=0.01)
    parser.add_argument("--min-rps", type=float, default=20.0)
    args = parser.parse_args()
    if not 1 <= args.requests <= 10_000 or not 1 <= args.concurrency <= 100:
        parser.error("requests must be 1-10000 and concurrency must be 1-100")
    if args.p95_ms <= 0 or not 0 <= args.max_failure_rate <= 1 or args.min_rps <= 0:
        parser.error("thresholds must be positive and failure rate must be 0-1")

    username = os.getenv("LOAD_USERNAME", "teacher")
    password = os.getenv("LOAD_PASSWORD", "demo123")
    status, login = request_json(
        f"{args.base_url}/api/v1/auth/login",
        "POST",
        body={"username": username, "password": password},
    )
    if status != 200 or not isinstance(login, dict) or not login.get("token"):
        print(json.dumps({"ok": False, "stage": "login", "status": status}, ensure_ascii=False))
        return 1
    token = str(login["token"])
    class_id = str(login.get("user", {}).get("classId", ""))

    def one(index: int) -> tuple[int, float]:
        path = "/health" if index % 5 == 0 else f"/api/v1/classes/{class_id}/materials"
        started = time.perf_counter()
        response_status, _ = request_json(f"{args.base_url}{path}", token=token)
        return response_status, (time.perf_counter() - started) * 1000

    batch_start = time.perf_counter()
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.concurrency) as executor:
        results = list(executor.map(one, range(args.requests)))
    report = summarize(results, time.perf_counter() - batch_start, args.concurrency,
                       args.p95_ms, args.max_failure_rate, args.min_rps)
    print(json.dumps(report, ensure_ascii=False))
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
