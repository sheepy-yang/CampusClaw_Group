# Spec: MySQL rollback verification

## ADDED Requirements

### Requirement: Atomic document and index update

The persistence transaction MUST leave both the old document and old indexes unchanged when a later index insertion fails. A subsequent valid update MUST commit the new document and indexes together.

#### Scenario: Index insertion fails after partial transaction work

- **Given** an existing document and index in an isolated MySQL test database
- **When** a designated new index insert fails after the document upsert and old index deletion
- **Then** the old payload and index remain and no new index exists

#### Scenario: Fault removed

- **Given** the index failure trigger is removed
- **When** the same update is retried
- **Then** the new payload and index commit and the old index is removed
