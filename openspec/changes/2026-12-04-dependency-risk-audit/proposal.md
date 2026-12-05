# Proposal: record and reduce residual dependency exposure

`make check-security` reports zero reachable vulnerable call paths, but source-mode `govulncheck` still identifies vulnerable versions in the API dependency graph. Keep the gate unchanged, record IDs and reachability, and apply only a compatible low-risk patch. Do not claim the entire dependency graph is vulnerability-free.
