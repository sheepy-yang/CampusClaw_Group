# Proposal: enforce measured Go coverage

Both Go modules have meaningful tests but no automated coverage threshold. The measured baseline is API 54.1% overall, MCP 73.7% overall, with business package baselines ranging from 65.7% to 78.7%. Add explicit overall and critical package floors that fail the local and CI gate.
