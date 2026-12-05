# Proposal: bounded retry for invalid review path output

The real model intermittently returns an invalid review-path structure, causing a live E2E failure after previous passes. Retry exactly once when the model output is malformed or fails the unchanged evidence-bound validator. Do not retry dependency errors or save an invalid plan.
