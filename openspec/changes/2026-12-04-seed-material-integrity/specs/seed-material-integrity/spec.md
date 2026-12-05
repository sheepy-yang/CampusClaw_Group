# Spec: seed material integrity

## ADDED Requirements

### Requirement: Grounded demo material

Every seeded material chunk MUST be an exact substring of its material's source content so the evidence provider can derive an immutable range. The provider MUST continue rejecting mismatched chunks.

#### Scenario: Seed material used for production

- **Given** a teacher selects the demo material for content generation
- **When** the server resolves all of its evidence chunks
- **Then** every chunk has a source range and production is not blocked by inconsistent seed data
