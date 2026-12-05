# Design: performance gate

Time the bounded batch excluding login setup, count all responses, calculate nearest-rank p50/p95/p99, and report duration and requests per second. Add configurable p95, failure-rate and minimum throughput floors. Keep network errors as failed requests. Unit test calculations and threshold failures without network calls. Mirror throughput in k6 with `http_reqs` rate threshold.
