# Proposal: isolate ordinary tests from real model configuration

Ordinary API tests currently load the repository `.env` and may call the real model gateway. A failed run can overwrite evaluation evidence. Make real gateway evaluation an explicit opt-in and keep ordinary tests deterministic.

## Scope

- Separate ordinary model tests from explicitly requested real gateway runs.
- Preserve meaningful assertions and the existing evidence format.
