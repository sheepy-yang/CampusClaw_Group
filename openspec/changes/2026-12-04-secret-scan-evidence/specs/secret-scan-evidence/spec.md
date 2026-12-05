# Spec: secret scan and evidence safety

## ADDED Requirements

### Requirement: Accurate secret detection

The security gate MUST detect literal credentials in eligible source and evidence files, MUST ignore a variable populated at runtime from a login response, and MUST fail if scanning itself fails.

#### Scenario: Runtime login token assignment

- **Given** a script assigns a token variable from a login response at runtime
- **When** the secret gate scans the script
- **Then** the assignment alone does not trigger a secret finding

#### Scenario: Literal credential

- **Given** an eligible temporary fixture contains a hard-coded API key, access token, or private-key marker
- **When** the secret gate scans the fixture
- **Then** the gate exits nonzero and identifies the file without printing the credential

#### Scenario: Scanner unavailable

- **Given** ripgrep is unavailable or returns an execution error
- **When** the secret gate runs
- **Then** the gate exits nonzero and reports that scanning could not execute

### Requirement: Sanitized smoke evidence

The frontend I/O smoke recorder MUST prevent session tokens, passwords, Authorization headers, and sensitive response payloads from entering generated evidence and terminal output.

#### Scenario: Successful login

- **Given** the login endpoint returns a token
- **When** the smoke script records the login case
- **Then** later requests can authenticate and the recorded response contains no recoverable token

#### Scenario: Login fails or response is malformed

- **Given** the login endpoint fails or omits its token
- **When** the smoke script parses the response
- **Then** the run fails with a sanitized diagnostic and does not write the raw response

#### Scenario: Historical evidence contains a token

- **Given** an existing JSONL or Markdown record contains a recoverable credential
- **When** the evidence is prepared for delivery
- **Then** the credential is redacted, the original test result remains accurate, and the redaction scope is documented

#### Scenario: Deployment smoke login

- **Given** a running local deployment returns a session token from login
- **When** the deployment smoke command checks login
- **Then** the command verifies success without printing the response body or token

#### Scenario: Custom assertion in frontend evidence

- **Given** a frontend I/O smoke case uses a callable assertion
- **When** the recorder writes JSONL and Markdown evidence
- **Then** it stores a serializable assertion description and the actual pass/fail result without raw credentials
