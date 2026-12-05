# Spec: test model isolation

## ADDED Requirements

### Requirement: Deterministic ordinary tests

Ordinary automated tests MUST NOT load local real model credentials or contact the real model gateway. They MUST continue to assert the same business outcomes using a deterministic model adapter.

#### Scenario: Local model credentials exist

- **Given** a local `.env` contains a model gateway URL and key
- **When** `go test ./...` runs without a real model opt-in
- **Then** the tests use deterministic model behavior and do not contact the gateway

### Requirement: Explicit real model evaluation

Real model evaluation MUST require an explicit opt-in, and its failures MUST remain visible rather than being converted to passes.

#### Scenario: Real model evaluation requested

- **Given** the operator sets `CAMPUSCLAW_REAL_LLM_TEST=1`
- **When** the model evaluation runs
- **Then** it loads the local gateway configuration and reports real success or failure
