# Proposal: use the fixed Go toolchain in every build path

PR #1 security failed at commit 19690f1 because CI used Go 1.27.3 and govulncheck found GO-2026-6859 in `net/http`. Local Go 1.27.4 did not reproduce that finding. Align CI and all three Go image builds on Go 1.27.4 without changing module language versions or weakening the security gate.
