# Design

Keep the existing review input and validator. Attempt generation at most twice. A model transport/dependency error ends immediately. A malformed response or validation failure permits one retry. Persist only the first validated draft. On exhaustion, preserve `MODEL_OUTPUT_INVALID`. The offline adapter remains deterministic, so CI has no external dependency.
