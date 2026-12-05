# Design: Go coverage gate

Use Go's own cover profiles and `go tool cover` for module totals. Read focused package percentages from `go test -cover` output. Enforce conservative floors below the measured baseline so normal output noise does not trigger failure; retain meaningful business coverage floors. Integrate the gate into `make check` and CI through the Make target. Do not exclude packages from overall coverage or alter assertions.
