# Spec: performance gate

## ADDED Requirements

### Requirement: Complete bounded load metrics

The load gate MUST report request, success and failure counts, failure rate, p50/p95/p99, mean and maximum latency, elapsed duration and requests per second. It MUST exit nonzero when latency, failure rate or throughput misses its configured threshold.

#### Scenario: All thresholds met

- **Given** a bounded load run meeting every configured threshold
- **When** the gate evaluates its measurements
- **Then** it reports all metrics and exits zero

#### Scenario: Any threshold missed

- **Given** latency, error rate or throughput misses its threshold
- **When** the gate evaluates its measurements
- **Then** it identifies the failure and exits nonzero
