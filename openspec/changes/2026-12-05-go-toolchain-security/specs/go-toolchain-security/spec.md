# Spec: Go toolchain security

## ADDED Requirements

### Requirement: Patched Go toolchain across build paths

CI verification and security jobs, and the API, Worker and MCP image build stages MUST use Go 1.27.4 or a later release containing the GO-2026-6859 fix. The project MUST keep govulncheck enabled and MUST preserve each module's appropriate minimum Go language version.

#### Scenario: PR security gate scans the fixed standard library

- **Given** the security job checks out the PR revision
- **When** `make check-security` invokes govulncheck
- **Then** the job uses Go 1.27.4 and does not report GO-2026-6859 from Go 1.27.3

#### Scenario: Container builds use the fixed compiler

- **Given** Compose builds the API, Worker and MCP services
- **When** each Dockerfile builds its Go executable
- **Then** each build stage uses `golang:1.27.4-alpine`

#### Scenario: Module language versions remain independent

- **Given** the API and MCP modules declare their minimum Go language versions
- **When** the build toolchain is patched
- **Then** those `go.mod` declarations remain unchanged unless a source or dependency requirement independently demands a change
