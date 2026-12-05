# Design: patch the Go build toolchain

## Cause and scope

The first PR #1 security run at `19690f1` used Go 1.27.3 through `actions/setup-go`, while the earlier local security scan used Go 1.27.4. `govulncheck` therefore reported GO-2026-6859 remotely but not locally. The finding affects standard-library `net/http` in Go 1.27.3: an HTTP/1 server can crash because of a `MaxBytesReader` header race. Go 1.27.4 contains the fix.

## Version alignment

Set both Go-using jobs in `.github/workflows/quality.yml` (`verify` and `security`) to Go 1.27.4. Set the build stage of `api/Dockerfile`, `api/Dockerfile.worker`, and `mcp-teaching-tools/Dockerfile` to `golang:1.27.4-alpine`. Compose builds these three Dockerfiles directly and supplies no separate Go version argument. Update active toolchain requirements in README, REQUIREMENTS, dependency documentation, and OpenSpec config. Keep earlier reports of actual Go 1.27.3 runs as historical evidence.

The `go` directives in `api/go.mod` (1.26.0) and `mcp-teaching-tools/go.mod` (1.24.2) express the modules' minimum language and dependency compatibility levels. They do not select the CI or image build toolchain. This standard-library security patch does not require changing those directives or upgrading module dependencies.

## Verification and security constraints

Strictly validate this OpenSpec change. Run API and MCP tests, vet, and source-mode govulncheck with Go 1.27.4; validate Compose and rebuild all three Go images. Run the complete `make check-security` gate, including secret scanning, Go security tests, both govulncheck invocations, and npm audit. Preserve the original failing CI evidence and distinguish local verification from the still unverified post-push CI result. Do not suppress GO-2026-6859, disable govulncheck, lower audit thresholds, or skip CI.
