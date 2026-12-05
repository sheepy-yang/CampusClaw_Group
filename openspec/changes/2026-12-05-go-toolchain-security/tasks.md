# Tasks: Go toolchain security patch

- [x] 1. Set all active CI and API, Worker, MCP image build toolchains to Go 1.27.4; update version requirements and quality gate evidence; run strict OpenSpec validation, security scans, builds and regression checks. Strict validation passed; API and MCP tests, vet and govulncheck passed; three Compose images built. The full local `make check-security` stopped at a missing WSL `rg` executable before scanning, so its overall result is not claimed as PASS.
