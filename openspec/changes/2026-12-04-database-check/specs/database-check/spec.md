# Spec: database check

## ADDED Requirements

### Requirement: Repeatable database structure and indexed reads

The database check MUST initialize an empty test database, repeat initialization without changing schema, verify required primary and secondary indexes, and confirm the class-scoped document list uses an index on representative data. The gate MUST fail when the test DSN is absent or any check fails.

#### Scenario: Empty isolated database

- **Given** an empty `_test` MySQL database
- **When** the schema initializer runs twice
- **Then** both runs succeed and required tables and indexes exist

#### Scenario: Representative indexed list

- **Given** at least 500 indexed test documents
- **When** the key list query is explained and timed
- **Then** MySQL uses an index on the index table and the measured query duration is recorded
