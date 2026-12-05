# Tasks: environment initialization

- [x] 1. Ensure local verification fills missing Compose settings while preserving nonempty configuration; isolated initialization regression, `docker compose config --quiet`, and actual `make verify` exited 0.
- [x] 2. Preserve literal ampersands in generated MySQL DSNs, repair only the known malformed demo value, and rerun isolated MySQL and environment gates. Final `make check` and isolated `make check-db` exited 0; malformed DSN startup regression passed.
