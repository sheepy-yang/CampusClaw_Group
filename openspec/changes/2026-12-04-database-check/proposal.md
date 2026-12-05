# Proposal: repeatable schema and query checks

The store initializes tables with `CREATE TABLE IF NOT EXISTS`, but no dedicated gate verifies repeat initialization, required keys or the indexed list query. Add an isolated MySQL check using the existing schema and query implementation.
