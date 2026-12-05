# Spec: exact citations for content generation

## ADDED Requirements

### Requirement: Model receives copyable immutable citations

The real content-production prompt MUST present complete server-derived citation objects for each allowed evidence chunk, including `sourceId`, `sourceVersion`, `chunkId`, `characterStart`, `characterEnd`, `contentHash`, and `snippet`. It MUST tell the model to copy an allowed object verbatim and keep grounded text equal to its cited snippet. The service MUST retain independent citation and grounding review; missing or changed fields MUST NOT be silently repaired.

#### Scenario: Evidence-bound prompt

- **Given** validated immutable course chunks
- **When** the gateway constructs a content-generation prompt
- **Then** every allowed chunk has a complete copyable citation object with its exact text as `snippet`

#### Scenario: Model omits a citation field

- **Given** a generated candidate omits or changes `snippet`
- **When** independent quality review runs
- **Then** the candidate remains `needs_revision` and cannot be published before a passing teacher-reviewed correction

### Requirement: Choice answer matches cited source

For choice exercises, the answer field MUST be an A–D option letter and its selected option MUST exactly equal the cited `snippet`; the prompt MUST state both conditions explicitly. A candidate whose selected option differs MUST remain in `needs_revision` until corrected and re-reviewed.

#### Scenario: Choice answer is not grounded

- **Given** a choice candidate whose selected option differs from its cited source text
- **When** independent quality review runs
- **Then** the candidate remains `needs_revision` and the teacher can correct it through the normal confirmation review
