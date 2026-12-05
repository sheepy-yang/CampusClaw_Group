# Spec: offline review path output

## ADDED Requirements

### Requirement: Evidence-bound demo output

The deterministic offline model MUST return review steps with the required fields, grounded in the supplied target knowledge point. The service MUST continue to reject unknown or missing knowledge points.

#### Scenario: Review evidence has a target

- **Given** the review request contains an evidence-derived target knowledge point
- **When** the offline model generates review steps
- **Then** every step has a valid type, title, detail and the supplied knowledge point

#### Scenario: No target supplied

- **Given** the review request lacks a target
- **When** the offline model generates review steps
- **Then** it does not invent a knowledge point and the service rejects invalid output
