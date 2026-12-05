# Spec: accurate dependency vulnerability reporting

## ADDED Requirements

### Requirement: Report residual dependency findings accurately

Security evidence MUST distinguish vulnerabilities in reachable called symbols from findings only in imported packages or required modules. Each residual finding MUST have its identifier, affected version, known fixed version and severity if supplied by an authoritative advisory. Missing severity data MUST be recorded as unknown. The security gate MUST remain enabled.

#### Scenario: No reachable vulnerable call path

- **Given** source-mode analysis reports no affected called symbols but reports dependency findings
- **When** the checklist summarizes security
- **Then** it records the called-path result and residual findings separately

#### Scenario: Compatible patch exists

- **Given** an isolated patch release fixes a dependency finding without increasing the project Go minimum
- **When** the patch is applied
- **Then** module verification and project regression pass before the finding is marked remediated

#### Scenario: Fixed modules require a newer Go minimum

- **Given** repository Docker, CI and README already require Go 1.27.3 or newer
- **When** fixed dependency releases require Go 1.25 or 1.26
- **Then** the module's declared minimum is updated consistently, all affected modules are retested, and no vulnerability is declared resolved until a new scan confirms it
