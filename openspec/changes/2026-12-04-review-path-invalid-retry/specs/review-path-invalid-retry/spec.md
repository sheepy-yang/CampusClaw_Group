# Spec: invalid review path retry

## ADDED Requirements

### Requirement: Bounded retry of invalid model output

The review-path service MUST retry generation at most once when model output is malformed or fails the existing evidence-bound output validator. It MUST NOT save an invalid plan or retry an unavailable model dependency. Exhaustion MUST return `MODEL_OUTPUT_INVALID`.

#### Scenario: Second output is valid

- **Given** the first review-path model output is invalid and the second is valid
- **When** a student requests a review path
- **Then** the service saves only the validated second output and returns that plan

#### Scenario: Both outputs are invalid

- **Given** both review-path model outputs are invalid
- **When** a student requests a review path
- **Then** the service returns `MODEL_OUTPUT_INVALID` and saves no plan

#### Scenario: Model dependency is unavailable

- **Given** the model call fails due to an unavailable dependency
- **When** a student requests a review path
- **Then** the service returns the dependency error without a second model call or a saved plan
