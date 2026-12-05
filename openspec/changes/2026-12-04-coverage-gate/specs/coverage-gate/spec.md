# Spec: Go coverage gate

## ADDED Requirements

### Requirement: Automatic coverage floors

The quality gate MUST measure statement coverage in both Go modules, check module-wide and selected business package floors, and return nonzero when any floor is missed. It MUST keep all packages in the module-wide calculation.

#### Scenario: Coverage meets floors

- **Given** all measured values meet configured thresholds
- **When** the coverage gate runs
- **Then** it reports values and exits zero

#### Scenario: Coverage misses a floor

- **Given** any measured value is below its configured threshold
- **When** the coverage gate runs
- **Then** it identifies that metric and exits nonzero
