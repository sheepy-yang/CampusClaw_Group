# Design: test model isolation

Use `CAMPUSCLAW_REAL_LLM_TEST=1` as the explicit opt-in for loading local gateway settings in evaluation tests. Ordinary runs clear gateway variables within test scope before client construction. Avoid writing evidence from a failed real gateway evaluation. Keep pipeline tests on the deterministic demo adapter unless they explicitly inject a model dependency.
