# Design: Go format gate

Run `gofmt -l` on both Go module trees from the repository root. Fail when it lists any files. Apply `gofmt` to the current baseline, then run the gate and complete regression checks. The existing CI `make check` step will execute the new gate.
