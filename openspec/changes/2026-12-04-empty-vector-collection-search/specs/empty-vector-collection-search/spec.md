# Spec: empty vector collection search

## ADDED Requirements

### Requirement: Safe search before collection initialization

Class-scoped search MUST treat a confirmed absent Qdrant collection as an empty vector result while preserving the class filter and any keyword hits. It MUST still fail on other Qdrant errors or an unexpected search 404 when the collection exists.

#### Scenario: No vector collection yet

- **Given** no material upsert has created the vector collection
- **When** an authenticated student searches their class
- **Then** search succeeds with zero vector hits or available class-scoped keyword hits

#### Scenario: Existing collection search fails

- **Given** the vector collection exists
- **When** its search endpoint returns 404 or another error
- **Then** retrieval fails visibly instead of silently returning empty hits
