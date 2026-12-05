# Spec: Go format gate

## ADDED Requirements

### Requirement: Formatting is mandatory

The local and CI quality gate MUST fail if any Go file in the API or MCP module differs from `gofmt` output.

#### Scenario: Unformatted Go file

- **Given** either Go module contains an unformatted file
- **When** the quality gate runs
- **Then** it reports the file and exits nonzero
