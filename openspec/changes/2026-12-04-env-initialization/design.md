# Design: environment initialization

Reuse `scripts/fill-env-defaults.sh` from the `env` Make target. Make `verify` depend on `env` before Compose validation. Add an isolated regression script that runs the initializer against a temporary environment file, checks missing and blank values are filled, and confirms existing nonempty model and database values are retained. Do not print values.
