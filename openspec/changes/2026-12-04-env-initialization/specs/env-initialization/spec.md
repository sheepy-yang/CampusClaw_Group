# Spec: environment initialization

## ADDED Requirements

### Requirement: Preserve and complete existing local configuration

The local verification entry point MUST fill missing or empty required demo infrastructure settings before Compose validation and MUST preserve nonempty existing values, including model gateway credentials.

#### Scenario: Older local environment

- **Given** an existing local environment file has model settings and missing infrastructure fields
- **When** local verification initializes the environment
- **Then** Compose-required fields are populated and the preexisting nonempty settings are unchanged

#### Scenario: Default DSN includes an ampersand

- **Given** an older environment file is missing `MYSQL_DSN`
- **When** the initialization script fills the demo DSN
- **Then** the DSN keeps the literal `&charset=utf8mb4` query parameter and parses as a valid MySQL DSN

#### Scenario: Known generated DSN corruption

- **Given** a local environment file contains the exact malformed demo DSN previously produced by an unescaped sed replacement
- **When** the initialization script runs again
- **Then** it repairs only that known demo value while preserving all unrelated nonempty settings

#### Scenario: Malformed DSN cannot silently select memory persistence

- **Given** API or Worker configuration contains a syntactically invalid `MYSQL_DSN`
- **When** the process validates startup configuration
- **Then** startup fails with a generic `MYSQL_DSN` error that does not reveal credentials
